"use client";

import { useEffect, useRef, useState } from "react";
import { finish, Result, Start, type Outcome } from "../shared";
import { sfx } from "../sound";
import { makeBoard, OddGrid, type Board } from "../odd-grid";

const SECONDS = 30;
const PENALTY = 3;

export default function OddOneOut() {
  const [board, setBoard] = useState<Board | null>(null);
  const [found, setFound] = useState(0);
  const [left, setLeft] = useState(SECONDS);
  const [wrong, setWrong] = useState(0);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const endsAt = useRef(0);
  const playing = board !== null && outcome === null;

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => {
      const remaining = (endsAt.current - Date.now()) / 1000;
      setLeft(Math.max(remaining, 0));
      if (remaining <= 0) {
        window.clearInterval(timer);
        setOutcome(finish("odd-one-out", found));
      }
    }, 100);
    return () => window.clearInterval(timer);
  }, [playing, found]);

  function begin() {
    endsAt.current = Date.now() + SECONDS * 1000;
    setLeft(SECONDS);
    setFound(0);
    setWrong(0);
    setOutcome(null);
    setBoard(makeBoard(0));
  }

  function tap(cell: number) {
    if (!board) return;
    if (cell === board.odd) {
      sfx("good");
      setFound(found + 1);
      setBoard(makeBoard(found + 1));
    } else {
      endsAt.current -= PENALTY * 1000;
      setWrong(wrong + 1);
      sfx("bad");
    }
  }

  if (!board) return <Start slug="odd-one-out" onStart={begin} />;
  if (outcome) {
    return (
      <Result slug="odd-one-out" outcome={outcome} onAgain={begin}>
        <p>This is the one that beat you. The square with a ring was the odd one.</p>
        <div className="play-odd is-small" style={{ gridTemplateColumns: `repeat(${board.size}, 1fr)` }} aria-hidden="true">
          {Array.from({ length: board.size ** 2 }, (_, cell) => (
            <span key={cell} className={cell === board.odd ? "is-odd" : ""} style={{ background: cell === board.odd ? board.other : board.base }} />
          ))}
        </div>
      </Result>
    );
  }
  return (
    <div className="play-stage">
      <div className="play-versus">
        <span>Found <b>{found}</b></span>
        <span>Time <b>{left.toFixed(1)}</b></span>
      </div>
      {/* A new key on every mistake replays the shake. */}
      <div key={wrong} className={wrong ? "play-odd-frame is-shaking" : "play-odd-frame"}>
        <OddGrid board={board} onTap={tap} />
      </div>
    </div>
  );
}
