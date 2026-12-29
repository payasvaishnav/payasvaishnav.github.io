"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || "";
const SEEN_KEY = "fun-card-seen";
const WAIT = 1500; // after the page has loaded, so it never slows the page down

function firstTime() {
  try {
    // A visitor who has played already knows about the games.
    const known = Object.keys(window.localStorage).some((key) => key === SEEN_KEY || key === "snake-best" || key.startsWith("play-"));
    window.localStorage.setItem(SEEN_KEY, "1");
    return !known;
  } catch {
    return false; // cannot remember it, so do not nag on every visit
  }
}

/** A small card about the games, shown once to each visitor. The video loads only if they tap it. */
export default function FunCard() {
  const [open, setOpen] = useState(false);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    let timer = 0;
    const wait = () => { timer = window.setTimeout(() => setOpen(firstTime()), WAIT); };
    if (document.readyState === "complete") wait();
    else window.addEventListener("load", wait, { once: true });
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("load", wait);
    };
  }, []);

  if (!open) return null;
  return (
    <aside className={playing ? "fun-card is-playing" : "fun-card"} aria-label="Games on this site">
      {playing ? (
        <video
          src={`${BASE_PATH}/fun-promo/promo.mp4`}
          width={600}
          height={750}
          autoPlay
          controls
          playsInline
          aria-label="A quick look at the games"
          onEnded={() => setPlaying(false)}
        />
      ) : (
        <button type="button" className="fun-card-play" aria-label="Play the video, with sound" onClick={() => setPlaying(true)}>
          {/* eslint-disable-next-line @next/next/no-img-element -- already the right size */}
          <img src={`${BASE_PATH}/fun-promo/thumb.jpg`} alt="" width={240} height={300} />
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor" /></svg>
        </button>
      )}
      <p>
        <span>Claude or Codex busy?</span>
        <Link href="/fun" prefetch={false}>Let&apos;s play →</Link>
      </p>
      <button type="button" className="share-close" aria-label="Close" onClick={() => setOpen(false)}>
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
          <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      </button>
    </aside>
  );
}
