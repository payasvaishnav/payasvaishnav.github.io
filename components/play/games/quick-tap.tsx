"use client";

import { useEffect, useRef, useState } from "react";
import { finish, Result, Start, type Outcome } from "../shared";
import { sfx } from "../sound";

const TRIES = 5;
const DECOYS = ["NOT YET", "NOPE", "WOW", "NOON", "WAIT", "KNOW"];
const pick = <T,>(list: T[]) => list[Math.floor(Math.random() * list.length)];

type Phase = "idle" | "wait" | "now" | "early" | "hit";

export default function QuickTap() {
  const [phase, setPhase] = useState<Phase>("idle");
  const [word, setWord] = useState("...");
  const [times, setTimes] = useState<number[]>([]);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const shownAt = useRef(0);

  useEffect(() => {
    if (phase !== "wait") return;
    const wait = 1400 + Math.random() * 2800;
    const timers = [window.setTimeout(() => {
      setWord("NOW");
      setPhase("now");
    }, wait)];
    // Sometimes a wrong word flashes first.
    if (Math.random() < 0.6) {
      const at = 500 + Math.random() * (wait - 1100);
      timers.push(
        window.setTimeout(() => setWord(pick(DECOYS)), at),
        window.setTimeout(() => setWord("..."), at + 450),
      );
    }
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [phase]);

  // The clock starts when NOW is actually painted.
  useEffect(() => {
    if (phase !== "now") return;
    shownAt.current = performance.now();
    const frame = requestAnimationFrame((time) => { shownAt.current = time; });
    return () => cancelAnimationFrame(frame);
  }, [phase]);

  function begin() {
    setTimes([]);
    setOutcome(null);
    setWord("...");
    setPhase("wait");
  }

  function press() {
    if (phase === "wait") {
      setPhase("early");
      sfx("bad");
    } else if (phase === "now") {
      const next = [...times, Math.max(Math.round(performance.now() - shownAt.current), 1)];
      setTimes(next);
      setPhase("hit");
      if (next.length < TRIES) sfx("good");
      if (next.length === TRIES) {
        setOutcome(finish("quick-tap", Math.round(next.reduce((sum, ms) => sum + ms, 0) / TRIES)));
      }
    } else {
      setWord("...");
      setPhase("wait");
    }
  }

  if (phase === "idle") return <Start slug="quick-tap" onStart={begin} />;
  if (outcome) {
    return (
      <Result slug="quick-tap" outcome={outcome} onAgain={begin}>
        <p>{times.map((ms) => `${ms}`).join(" · ")} ms</p>
        <p>Most people land between 200 and 350 ms, and a slow screen adds a little.</p>
      </Result>
    );
  }

  return (
    <div className="play-stage">
      <p className="muted">Try {Math.min(times.length + (phase === "hit" ? 0 : 1), TRIES)} of {TRIES}</p>
      <button
        type="button"
        className={`play-pad is-${phase}`}
        // pointerdown, because click waits for the finger to lift
        onPointerDown={press}
        onKeyDown={(event) => {
          if (event.repeat || (event.key !== " " && event.key !== "Enter")) return;
          event.preventDefault();
          press();
        }}
      >
        {phase === "early" ? "Too soon! Tap to retry" : phase === "hit" ? `${times.at(-1)} ms. Tap for the next` : word}
      </button>
    </div>
  );
}
