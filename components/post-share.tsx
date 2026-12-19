"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Check, Copy, Download, ImageIcon, Share2, X } from "lucide-react";
import { FaLinkedin, FaXTwitter } from "react-icons/fa6";
import ColorPicker from "@/components/color-picker";

type PostShareProps = {
  /** Site path of the page being shared, e.g. "/library/my-post/". */
  path: string;
  title: string;
  /** Section label printed on the card, e.g. "Library". */
  eyebrow: string;
  /** What the page is, for the message: "blog post", "design note"... */
  noun: string;
  /** Shown under the title on the card. */
  description?: string;
};

const SHARE_BASE_URL = "https://payasvaishnav.github.io";
const SITE_NAME = "Payas Vaishnav";
const SITE_HOST = "payasvaishnav.github.io";
const TWITTER_HANDLE = "@payasvaishnav";
const LINKEDIN_HANDLE = "@payasv";

const ACCENTS = [
  { name: "Blue", value: "#8ab4ff" },
  { name: "Mint", value: "#5eead4" },
  { name: "Amber", value: "#fbbf24" },
  { name: "Coral", value: "#fb7185" },
  { name: "Violet", value: "#a78bfa" },
  { name: "Lime", value: "#a3e635" },
] as const;

const DEFAULT_CUSTOM = "#ff8a3d";
const CARD = { width: 1200, height: 630 };
const COLORS = { background: "#161616", foreground: "#f1f1f1", muted: "#8e8e8e" };

function titleSize(title: string) {
  if (title.length <= 28) return 96;
  if (title.length <= 48) return 80;
  if (title.length <= 72) return 66;
  return 56;
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number) {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(next).width > maxWidth) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/** At most `max` lines; the last one ends in an ellipsis if text was cut. */
function clampLines(ctx: CanvasRenderingContext2D, lines: string[], max: number, maxWidth: number) {
  if (lines.length <= max) return lines;
  const kept = lines.slice(0, max);
  let last = kept[max - 1].replace(/[.,;:\s]+$/, "");
  while (last && ctx.measureText(`${last}\u2026`).width > maxWidth) {
    last = last.replace(/\s*\S+$/, "");
  }
  kept[max - 1] = `${last}\u2026`;
  return kept;
}

type CardContent = { title: string; eyebrow: string; description?: string; accent: string };

/** Paints the share card. The same drawing is the preview and the download. */
function drawCard(canvas: HTMLCanvasElement, { title, eyebrow, description, accent }: CardContent) {
  const ctx = canvas.getContext("2d") as
    | (CanvasRenderingContext2D & { letterSpacing?: string })
    | null;
  if (!ctx) return;

  canvas.width = CARD.width;
  canvas.height = CARD.height;
  const family = getComputedStyle(document.body).fontFamily || "sans-serif";
  const left = 104;
  const right = CARD.width - 88;
  const textWidth = Math.min(right - left, 960);

  ctx.fillStyle = COLORS.background;
  ctx.fillRect(0, 0, CARD.width, CARD.height);
  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, 16, CARD.height);

  ctx.textBaseline = "top";
  ctx.letterSpacing = "0px";

  ctx.font = `600 28px ${family}`;
  ctx.fillStyle = COLORS.foreground;
  ctx.textAlign = "left";
  ctx.fillText(SITE_NAME, left, 64);

  ctx.font = `400 28px ${family}`;
  ctx.fillStyle = COLORS.muted;
  ctx.textAlign = "right";
  ctx.fillText(SITE_HOST, right, 64);
  ctx.textAlign = "left";

  // The text block is anchored to the bottom: description, then title, then label.
  let bottom = CARD.height - 76;

  let descLines: string[] = [];
  const descSize = 30;
  const descLineHeight = descSize * 1.35;
  if (description) {
    ctx.font = `400 ${descSize}px ${family}`;
    ctx.letterSpacing = "0px";
    descLines = clampLines(ctx, wrapLines(ctx, description, textWidth), 2, textWidth);
  }
  const descTop = bottom - descLines.length * descLineHeight;
  ctx.fillStyle = COLORS.muted;
  descLines.forEach((line, index) => ctx.fillText(line, left, descTop + index * descLineHeight));
  if (descLines.length) bottom = descTop - 26;

  const size = titleSize(title);
  ctx.font = `700 ${size}px ${family}`;
  ctx.letterSpacing = "-3px";
  const titleLines = wrapLines(ctx, title, right - left);
  const titleLineHeight = size * 1.06;
  const titleTop = bottom - titleLines.length * titleLineHeight;
  ctx.fillStyle = COLORS.foreground;
  titleLines.forEach((line, index) =>
    ctx.fillText(line, left, titleTop + index * titleLineHeight),
  );

  ctx.font = `400 28px ${family}`;
  ctx.letterSpacing = "4px";
  ctx.fillStyle = accent;
  ctx.fillText(eyebrow.toUpperCase(), left, titleTop - 24 - 30);
}

const noSubscribe = () => () => {};
const supportsNativeShare = () => typeof navigator.share === "function";
const supportsImageCopy = () => typeof ClipboardItem !== "undefined" && !!navigator.clipboard?.write;

function toBlob(canvas: HTMLCanvasElement): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
}

export default function PostShare({ path, title, eyebrow, noun, description }: PostShareProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [preset, setPreset] = useState<string>(ACCENTS[0].value);
  const [custom, setCustom] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [imageCopied, setImageCopied] = useState<"idle" | "done" | "failed">("idle");
  // false on the server and during hydration, then the real answer.
  const canNativeShare = useSyncExternalStore(noSubscribe, supportsNativeShare, () => false);
  const canCopyImage = useSyncExternalStore(noSubscribe, supportsImageCopy, () => false);

  const accent = custom ?? preset;
  const postUrl = `${SHARE_BASE_URL}${path}`;
  const fileName = `${path.split("/").filter(Boolean).pop() ?? "card"}-card.png`;

  // The same short message everywhere, with the right handle for each place.
  const messageBy = (by: string) =>
    `Hey, I read this ${noun} by ${by}. I highly recommend reading it!`;
  const plainMessage = messageBy(SITE_NAME);
  const twitterHref = `https://twitter.com/intent/tweet?url=${encodeURIComponent(postUrl)}&text=${encodeURIComponent(messageBy(TWITTER_HANDLE))}`;
  const linkedinHref = `https://www.linkedin.com/feed/?shareActive=true&text=${encodeURIComponent(`${messageBy(LINKEDIN_HANDLE)}\n\n${postUrl}`)}`;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let cancelled = false;
    // Wait for the web font so the card isn't drawn in a fallback face.
    void document.fonts.ready.then(() => {
      if (!cancelled) drawCard(canvas, { title, eyebrow, description, accent });
    });
    return () => {
      cancelled = true;
    };
  }, [title, eyebrow, description, accent]);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(postUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    } catch {
      setCopied(false);
    }
  }

  async function copyImage() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      // Safari only allows the write if the blob is handed over as a promise.
      const blob = toBlob(canvas).then((result) => {
        if (!result) throw new Error("No image");
        return result;
      });
      await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
      setImageCopied("done");
    } catch {
      setImageCopied("failed");
    }
    window.setTimeout(() => setImageCopied("idle"), 1600);
  }

  async function downloadCard() {
    const canvas = canvasRef.current;
    const blob = canvas && (await toBlob(canvas));
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function nativeShare() {
    const canvas = canvasRef.current;
    const blob = canvas && (await toBlob(canvas));
    const file = blob ? new File([blob], fileName, { type: "image/png" }) : null;
    try {
      if (file && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ title, text: plainMessage, url: postUrl, files: [file] });
      } else {
        await navigator.share({ title, text: plainMessage, url: postUrl });
      }
    } catch {
      // The person closed the share sheet.
    }
  }

  const linkActions = (
    <>
      <button type="button" className="post-share-action" onClick={copyLink}>
        {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
        {copied ? "Copied" : "Copy link"}
      </button>
      <a
        className="post-share-action"
        href={twitterHref}
        target="_blank"
        rel="noopener noreferrer"
      >
        <FaXTwitter size={13} aria-hidden="true" />
        Twitter
      </a>
      <a
        className="post-share-action"
        href={linkedinHref}
        target="_blank"
        rel="noopener noreferrer"
      >
        <FaLinkedin size={13} aria-hidden="true" />
        LinkedIn
      </a>
    </>
  );

  return (
    <section className="post-share" aria-label="Share this page">
      <div className="post-share-actions">
        <button
          type="button"
          className="post-share-action"
          onClick={() => dialogRef.current?.showModal()}
        >
          <Share2 size={14} aria-hidden="true" />
          Share
        </button>
        {linkActions}
      </div>

      <dialog
        ref={dialogRef}
        className="share-dialog"
        aria-label="Share this page"
        onClick={(event) => {
          if (event.target === dialogRef.current) dialogRef.current?.close();
        }}
      >
        <div className="share-dialog-body">
          <div className="share-dialog-head">
            <p className="share-dialog-title">Share</p>
            <button
              type="button"
              className="share-close"
              aria-label="Close"
              onClick={() => dialogRef.current?.close()}
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>

          <canvas
            ref={canvasRef}
            className="share-card"
            role="img"
            aria-label={`Share card for ${title}`}
          />

          <div className="share-swatches" role="radiogroup" aria-label="Card color">
            {ACCENTS.map((option) => (
              <button
                key={option.value}
                type="button"
                role="radio"
                aria-checked={!custom && preset === option.value}
                aria-label={option.name}
                title={option.name}
                className="share-swatch"
                style={{ background: option.value }}
                onClick={() => {
                  setPreset(option.value);
                  setCustom(null);
                  setPickerOpen(false);
                }}
              />
            ))}
            <button
              type="button"
              className="share-swatch share-swatch-custom"
              title="Pick your own color"
              aria-label="Custom color"
              aria-expanded={pickerOpen}
              data-active={custom ? "true" : "false"}
              style={custom ? { background: custom } : undefined}
              onClick={() => {
                if (!custom) setCustom(DEFAULT_CUSTOM);
                setPickerOpen((open) => !open);
              }}
            />
          </div>

          {pickerOpen && <ColorPicker value={custom ?? DEFAULT_CUSTOM} onChange={setCustom} />}

          <div className="post-share-actions">
            <button type="button" className="post-share-action" onClick={downloadCard}>
              <Download size={14} aria-hidden="true" />
              Download
            </button>
            {canCopyImage && (
              <button type="button" className="post-share-action" onClick={copyImage}>
                {imageCopied === "done" ? (
                  <Check size={14} aria-hidden="true" />
                ) : (
                  <ImageIcon size={14} aria-hidden="true" />
                )}
                {imageCopied === "done"
                  ? "Image copied"
                  : imageCopied === "failed"
                    ? "Use Download"
                    : "Copy image"}
              </button>
            )}
            {linkActions}
            {canNativeShare && (
              <button type="button" className="post-share-action" onClick={nativeShare}>
                <Share2 size={14} aria-hidden="true" />
                More…
              </button>
            )}
          </div>
        </div>
      </dialog>
    </section>
  );
}
