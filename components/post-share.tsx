"use client";

import { Anton, Permanent_Marker } from "next/font/google";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Check, Copy, Download, ImageIcon, Share2, X } from "lucide-react";
import { FaLinkedin, FaXTwitter } from "react-icons/fa6";
import ColorPicker from "@/components/color-picker";
import { BACKDROPS, CARD, SHADOW, TILT, cardBackground, cardColors, layoutCard } from "@/lib/share-card";

// Only downloaded when the popup opens.
const anton = Anton({ subsets: ["latin"], weight: "400", preload: false });
const marker = Permanent_Marker({ subsets: ["latin"], weight: "400", preload: false });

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
const TWITTER_HANDLE = "@payasvaishnav";
const LINKEDIN_HANDLE = "@payasv";

const DEFAULT_CUSTOM = "#ff8a3d";

type CardContent = { title: string; eyebrow: string; description?: string; backdrop: string };

/** Loads what the card is drawn with: both fonts and the backdrop. */
async function loadCardParts(backdrop: string, hasDetail: boolean) {
  const image = new Image();
  image.src = cardBackground(backdrop, hasDetail);
  await Promise.all([
    image.decode(),
    // A font that fails to load falls back to the next one in its list.
    document.fonts.load(`40px ${anton.style.fontFamily}`).catch(() => []),
    document.fonts.load(`40px ${marker.style.fontFamily}`).catch(() => []),
  ]);
  return image;
}

/** Paints the share card, the same one link previews show. This drawing is the preview and the download. */
function drawCard(canvas: HTMLCanvasElement, background: HTMLImageElement, { title, eyebrow, description, backdrop }: CardContent) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const colors = cardColors(backdrop);
  const layout = layoutCard(title, description);

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(background, 0, 0, CARD.width, CARD.height);
  ctx.translate(CARD.width / 2, CARD.height / 2);
  ctx.rotate((TILT * Math.PI) / 180);
  ctx.translate(-CARD.width / 2, -CARD.height / 2);
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";

  layout.title.forEach((line, index) => {
    ctx.font = `400 ${line.size}px ${anton.style.fontFamily}`;
    ctx.fillStyle = colors.shadow;
    for (let step = SHADOW; step > 0; step--) ctx.fillText(line.text, line.x + step, line.baseline + step);
    ctx.fillStyle = index > 0 && index === layout.title.length - 1 ? colors.lastLine : colors.title;
    ctx.fillText(line.text, line.x, line.baseline);
  });

  ctx.fillStyle = colors.paper;
  for (const line of layout.detail) {
    ctx.font = `400 ${line.size}px ${anton.style.fontFamily}`;
    ctx.fillText(line.text, line.x, line.baseline);
  }

  function tape(text: string, side: "left" | "right", tilt: number) {
    if (!ctx) return;
    ctx.font = `400 34px ${marker.style.fontFamily}`;
    const [width, height] = [ctx.measureText(text).width + 40, 56];
    ctx.save();
    ctx.translate(side === "left" ? 52 + width / 2 : 1148 - width / 2, 36 + height / 2);
    ctx.rotate((tilt * Math.PI) / 180);
    ctx.fillStyle = colors.ink;
    ctx.fillRect(-width / 2 + 5, -height / 2 + 5, width, height);
    ctx.fillStyle = colors.paper;
    ctx.fillRect(-width / 2, -height / 2, width, height);
    ctx.fillStyle = colors.ink;
    ctx.fillText(text, -width / 2 + 20, 12);
    ctx.restore();
  }
  tape(eyebrow.toLowerCase(), "left", -1.5);
  tape(SITE_NAME.toLowerCase(), "right", 3);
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
  const [preset, setPreset] = useState<string>(BACKDROPS[0].value);
  const [custom, setCustom] = useState<string | null>(null);
  const [opened, setOpened] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [imageCopied, setImageCopied] = useState<"idle" | "done" | "failed">("idle");
  // false on the server and during hydration, then the real answer.
  const canNativeShare = useSyncExternalStore(noSubscribe, supportsNativeShare, () => false);
  const canCopyImage = useSyncExternalStore(noSubscribe, supportsImageCopy, () => false);

  const backdrop = custom ?? preset;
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
    if (!canvas || !opened) return;
    let cancelled = false;
    void loadCardParts(backdrop, Boolean(description)).then((background) => {
      if (!cancelled) drawCard(canvas, background, { title, eyebrow, description, backdrop });
    });
    return () => {
      cancelled = true;
    };
  }, [opened, title, eyebrow, description, backdrop]);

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
          onClick={() => {
            setOpened(true);
            dialogRef.current?.showModal();
          }}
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
            width={CARD.width}
            height={CARD.height}
            className="share-card"
            role="img"
            aria-label={`Share card for ${title}`}
          />

          <div className="share-swatches" role="radiogroup" aria-label="Card color">
            {BACKDROPS.map((option) => (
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
