"use client";

import { useEffect } from "react";
import Link from "next/link";
import { GAMES } from "@/lib/games";
import { useDaily, useToday } from "./daily-store";
import { useStars } from "./scores";
import { setSound, setTune, useSoundOn, wakeMusic } from "./sound";

const WEEK = 7;

/** The row at the top of every Play page. In a game it also holds the title and the way back. */
export default function PlayBar({ slug, title }: { slug: string; title?: string }) {
  const today = useToday();
  const { streak, done } = useDaily(today);
  const stars = useStars();
  const sound = useSoundOn();

  useEffect(() => setTune(slug), [slug]);

  // The streak ends today if today is done, otherwise yesterday.
  const lit = (daysAgo: number) => (done ? daysAgo < streak : daysAgo > 0 && daysAgo <= streak);
  const days = `${streak} day streak`;

  return (
    <div className={title ? "play-bar is-slim" : "play-bar"}>
      {title && (
        <>
          <Link href="/fun" className="play-chip" aria-label="All games">←</Link>
          <h1>{title}</h1>
          <span className="play-bar-gap" />
        </>
      )}
      <Link
        href="/fun/daily"
        className={streak > 0 ? "play-streak is-lit" : "play-streak"}
        aria-label={streak > 0 ? days : "Start a streak"}
        title={done ? "Today is done. See you tomorrow!" : "Finish today's challenge to keep the fire going"}
      >
        <span className="play-flame" aria-hidden="true">🔥</span>
        {title ? <b>{streak}</b> : (
          <>
            <b>{streak > 0 ? days : "Start a streak"}</b>
            <span className="play-week" aria-hidden="true">
              {Array.from({ length: WEEK }, (_, index) => {
                const daysAgo = WEEK - 1 - index;
                return <i key={index} className={`${lit(daysAgo) ? "is-lit" : ""}${daysAgo === 0 ? " is-today" : ""}`} />;
              })}
            </span>
          </>
        )}
      </Link>
      {!title && (
        <>
          <span className="play-chip" title="Earn up to three stars in every game">⭐ {stars} / {GAMES.length * 3}</span>
          <span className="play-bar-gap" />
        </>
      )}
      <button
        type="button"
        className="play-chip"
        aria-pressed={sound}
        aria-label="Music and sounds"
        onClick={(event) => {
          wakeMusic();
          setSound(!sound);
          event.currentTarget.blur(); // so space goes back to the game
        }}
      >
        {sound ? "🎵" : "🔇"}{!title && <span className="play-music-word">Music {sound ? "on" : "off"}</span>}
      </button>
    </div>
  );
}
