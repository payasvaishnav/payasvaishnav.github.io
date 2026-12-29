"use client";

import { useEffect, useState, type MouseEvent } from "react";
import { FaTelegram, FaWhatsapp, FaXTwitter } from "react-icons/fa6";
import { getGame } from "@/lib/games";
import { challengeUrl, NAME_LIMIT, readName, saveName } from "./challenge";
import { drawScoreCard } from "./score-card";

type Card = { file: File; url: string };

const canShareFile = (file: File) => Boolean(navigator.canShare?.({ files: [file] }));
const onPhone = () => window.matchMedia("(pointer: coarse)").matches;

async function copyCard(card: Card) {
  try {
    await navigator.clipboard.write([new ClipboardItem({ "image/png": card.file })]);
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
  const [card, setCard] = useState<Card | null>(null);
  const [note, setNote] = useState("");
  const game = getGame(slug)!;
  const url = challengeUrl(score, name, day);
  const text = [game.boast(game.format(score)), label && `Topic: ${label}`, extra, "Think you can beat me?"].filter(Boolean).join("\n");

  // Drawn ahead of time: phones only allow sharing right after a tap.
  useEffect(() => {
    let stale = false;
    let made = "";
    const timer = window.setTimeout(async () => {
      const blob = await drawScoreCard({ slug, score, name: name.trim(), kicker: day ? `#${day}` : label && `: ${label}` }).catch(() => null);
      if (stale || !blob) return;
      made = URL.createObjectURL(blob);
      setCard({ url: made, file: new File([blob], `${slug}-score.png`, { type: "image/png" }) });
    }, 150);
    return () => {
      stale = true;
      window.clearTimeout(timer);
      if (made) window.setTimeout(() => URL.revokeObjectURL(made), 1000);
    };
  }, [slug, score, name, day, label]);

  const tell = (message: string) => {
    setNote(message);
    window.setTimeout(() => setNote(""), 4000);
  };

  /** The device's own share sheet, with the picture attached. */
  async function shareCard() {
    if (!card) return;
    if (canShareFile(card.file)) {
      try {
        await navigator.share({ files: [card.file], text: `${text}\n${url}` });
      } catch {
        // closed without sharing
      }
      return;
    }
    tell(await copyCard(card) ? "Card copied. Paste it anywhere!" : "Couldn't share it here. Save the card instead.");
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(`${text}\n${url}`);
      tell("Link copied. Paste it to a friend!");
    } catch {
      tell("Couldn't copy the link.");
    }
  }

  // These sites take text and a link, but no picture. On a computer the card is
  // copied first, so it only needs a paste.
  const apps = [
    { name: "WhatsApp", Icon: FaWhatsapp, href: `https://wa.me/?text=${encodeURIComponent(`${text}\n${url}`)}` },
    { name: "X", Icon: FaXTwitter, href: `https://x.com/intent/post?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}` },
    { name: "Telegram", Icon: FaTelegram, href: `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}` },
  ];

  async function openApp(event: MouseEvent<HTMLAnchorElement>, app: string, href: string) {
    if (!card || onPhone()) return; // the plain link opens the app
    event.preventDefault();
    if (await copyCard(card)) tell(`Card copied. Paste it into ${app} with Ctrl or ⌘ + V.`);
    window.open(href, "_blank", "noopener");
  }

  return (
    <div className="play-share">
      {card
        // eslint-disable-next-line @next/next/no-img-element -- made in the browser, nothing to optimise
        ? <img src={card.url} width={1080} height={1350} alt={`Score card: ${game.title}, ${game.format(score)}`} />
        : <span className="play-share-blank" />}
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
        <button type="button" className="play-button is-hot" disabled={!card} onClick={shareCard}>
          {card && !canShareFile(card.file) ? "Copy the card" : "Share the card"}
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
          <button type="button" onClick={copyLink}>Copy link</button>
          {card && <a href={card.url} download={card.file.name}>Save card</a>}
        </div>
        <span className="play-share-note" role="status">{note}</span>
      </div>
    </div>
  );
}
