"use client";

import { useEffect, useState, type MouseEvent } from "react";
import { FaTelegram, FaWhatsapp, FaXTwitter } from "react-icons/fa6";
import { captionOf, getGame } from "@/lib/games";
import { challengeUrl, NAME_LIMIT, readName, saveName } from "./challenge";
import { CARD_COLOURS, drawScoreCard, randomColour } from "./score-card";

type Card = { file: File; url: string; data: string };

const canShareFile = (file: File) => Boolean(navigator.canShare?.({ files: [file] }));
const onPhone = () => window.matchMedia("(pointer: coarse)").matches;

const readAsDataUrl = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });

const escape = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/**
 * Copies the card, and the caption with it if there is one. The app it is pasted
 * into picks what it can use: chats take the picture, text boxes the caption, and
 * emails and documents both.
 */
async function copyCard(card: Card, caption?: string, link?: string) {
  const picture = { "image/png": card.file };
  if (caption && link) {
    const page = `<p>${escape(caption).replace(/\n/g, "<br>")}<br><a href="${escape(link)}">${escape(link)}</a></p><p><img src="${card.data}" width="432" height="540" alt="Score card"></p>`;
    try {
      await navigator.clipboard.write([new ClipboardItem({
        ...picture,
        "text/plain": new Blob([`${caption}\n${link}`], { type: "text/plain" }),
        "text/html": new Blob([page], { type: "text/html" }),
      })]);
      return true;
    } catch {
      // some browsers take one kind at a time: at least copy the picture
    }
  }
  try {
    await navigator.clipboard.write([new ClipboardItem(picture)]);
    return true;
  } catch {
    return false;
  }
}

/** The score as a picture, and the ways to send it. */
export default function SharePanel({ slug, score, day, label, extra }: {
  slug: string;
  score: number;
  /** Daily only: which day's challenge this was. */
  day?: number;
  label?: string;
  extra?: string;
}) {
  // Only rendered after a game, so never on the server.
  const [name, setName] = useState(readName);
  const [colour, setColour] = useState(randomColour);
  const [card, setCard] = useState<Card | null>(null);
  const [note, setNote] = useState("");
  const game = getGame(slug)!;
  const url = challengeUrl(score, name, day);
  const text = [captionOf(game, score, label), extra].filter(Boolean).join("\n");
  const caption = `${text}\n${url}`;

  // Drawn ahead of time: phones only allow sharing right after a tap.
  useEffect(() => {
    let stale = false;
    let made = "";
    const timer = window.setTimeout(async () => {
      const blob = await drawScoreCard({ slug, score, name: name.trim(), colour, kicker: day ? `#${day}` : label && `: ${label}` }).catch(() => null);
      const data = blob && await readAsDataUrl(blob).catch(() => "");
      if (stale || !blob) return;
      made = URL.createObjectURL(blob);
      setCard({ url: made, data: data || "", file: new File([blob], `${slug}-score.png`, { type: "image/png" }) });
    }, 150);
    return () => {
      stale = true;
      window.clearTimeout(timer);
      if (made) window.setTimeout(() => URL.revokeObjectURL(made), 1000);
    };
  }, [slug, score, name, colour, day, label]);

  const tell = (message: string) => {
    setNote(message);
    window.setTimeout(() => setNote(""), 7000);
  };

  /** The device's own share sheet, with the picture and the caption. */
  async function shareCard() {
    if (!card) return;
    if (!canShareFile(card.file)) return copyBoth();
    // Some apps keep only the picture, so the caption waits on the clipboard too.
    navigator.clipboard?.writeText(caption).catch(() => {});
    try {
      await navigator.share({ files: [card.file], text: caption });
      tell("If the caption didn't come along, just paste it. It's copied.");
    } catch {
      // closed without sharing
    }
  }

  async function copyBoth() {
    if (!card) return;
    tell(await copyCard(card, text, url)
      ? "Card and caption copied! If only the picture pastes, tap Copy caption and paste again."
      : "Couldn't copy it here. Save the card instead.");
  }

  async function copyCaption() {
    try {
      await navigator.clipboard.writeText(caption);
      tell("Caption and link copied. Paste away!");
    } catch {
      tell("Couldn't copy the caption.");
    }
  }

  // These links carry the caption but no picture. So phones get the share sheet
  // instead, and on a computer the card is copied first and only needs a paste.
  const apps = [
    { name: "WhatsApp", Icon: FaWhatsapp, href: `https://wa.me/?text=${encodeURIComponent(caption)}` },
    { name: "X", Icon: FaXTwitter, href: `https://x.com/intent/post?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}` },
    { name: "Telegram", Icon: FaTelegram, href: `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}` },
  ];

  async function openApp(event: MouseEvent<HTMLAnchorElement>, app: string, href: string) {
    if (!card || (onPhone() && !canShareFile(card.file))) return; // the plain link opens the app
    event.preventDefault();
    if (onPhone()) return shareCard();
    if (await copyCard(card)) tell(`The caption is in ${app} already. Add the card with Ctrl or ⌘ + V.`);
    window.open(href, "_blank", "noopener");
  }

  return (
    <div className="play-share">
      {card
        // eslint-disable-next-line @next/next/no-img-element -- made in the browser, nothing to optimise
        ? <img src={card.url} width={1080} height={1350} alt={`Score card: ${game.title}, ${game.format(score)}`} />
        : <span className="play-share-blank" style={{ background: colour }} />}
      <div>
        <label>
          Your name on the card
          <input
            type="text"
            value={name}
            maxLength={NAME_LIMIT}
            placeholder="Optional"
            autoComplete="given-name"
            onChange={(event) => {
              setName(event.target.value);
              saveName(event.target.value);
            }}
          />
        </label>
        <div className="play-swatches" role="group" aria-label="Card colour">
          {CARD_COLOURS.map((option) => (
            <button
              key={option.name}
              type="button"
              aria-label={option.name}
              aria-pressed={option.colour === colour}
              title={option.name}
              style={{ background: option.colour }}
              onClick={() => setColour(option.colour)}
            />
          ))}
        </div>
        <button type="button" className="play-button is-hot" disabled={!card} onClick={shareCard}>
          {card && !canShareFile(card.file) ? "Copy card + caption" : "Share card + caption"}
        </button>
        <div className="play-apps">
          {apps.map(({ name: app, Icon, href }) => (
            <a
              key={app}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Share on ${app}`}
              title={`Share on ${app}`}
              onClick={(event) => openApp(event, app, href)}
            >
              <Icon aria-hidden="true" />
            </a>
          ))}
        </div>
        <div className="play-share-more">
          {card && canShareFile(card.file) && <button type="button" onClick={copyBoth}>Copy card</button>}
          <button type="button" onClick={copyCaption}>Copy caption</button>
          {card && <a href={card.url} download={card.file.name}>Save card</a>}
        </div>
        <span className="play-share-note" role="status">{note}</span>
      </div>
    </div>
  );
}
