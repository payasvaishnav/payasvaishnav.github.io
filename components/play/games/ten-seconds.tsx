"use client";

import { useEffect, useRef, useState } from "react";
import { finish, Result, Start, type Outcome } from "../shared";
import { sfx } from "../sound";

const ROUNDS = [
  { target: 10, note: "The clock hides after 3 seconds. Stop it at 10." },
  { target: 7, note: "No clock at all this time. Stop at 7." },
  { target: 10, note: "Here is a clock. It lies. Stop at a real 10." },
];

const seconds = (ms: number) => (ms / 1000).toFixed(2);

/** Runs too fast, then too slow, so it is no help. */
const lyingClock = (ms: number) => ms * 1.25 + Math.sin(ms / 900) * 900;

export default function TenSeconds() {
  const [round, setRound] = useState(-1);
  const [running, setRunning] = useState(false);
  const [stops, setStops] = useState<number[]>([]);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const startedAt = useRef(0);
  const face = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    if (!running) return;
    let frame = 0;
    const tick = () => {
      const elapsed = performance.now() - startedAt.current;
      let text = "?";
      if (round === 0 && elapsed < 3000) text = seconds(elapsed);
      if (round === 2) text = seconds(Math.max(lyingClock(elapsed), 0));
      if (face.current) face.current.textContent = text;
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [running, round]);

  function begin() {
    setRound(0);
    setStops([]);
    setOutcome(null);
    setRunning(false);
  }

  function press() {
    if (!running) {
      if (stops.length > round) {
        setRound(round + 1);
        return;
      }
      sfx("move");
      startedAt.current = performance.now();
      setRunning(true);
      return;
    }
    const elapsed = performance.now() - startedAt.current;
    if (elapsed < 300) return; // a double tap, not a guess
    const next = [...stops, elapsed];
    setStops(next);
    setRunning(false);
    if (next.length < ROUNDS.length) sfx("good");
    if (next.length === ROUNDS.length) {
      const off = next.map((ms, index) => Math.abs(ms - ROUNDS[index].target * 1000));
      setOutcome(finish("ten-seconds", Math.round(off.reduce((sum, ms) => sum + ms, 0) / off.length)));
    }
  }

  if (round < 0) return <Start slug="ten-seconds" onStart={begin} />;
  if (outcome) {
    const drift = stops.reduce((sum, ms, index) => sum + ms - ROUNDS[index].target * 1000, 0);
    return (
      <Result slug="ten-seconds" outcome={outcome} onAgain={begin}>
        <ul>
          {stops.map((ms, index) => (
            <li key={index}>Target {ROUNDS[index].target}.00, you stopped at {seconds(ms)}</li>
          ))}
        </ul>
        <p>{drift < 0 ? "You rush. Your seconds are shorter than real ones." : "You linger. Your seconds are longer than real ones."}</p>
      </Result>
    );
  }

  const { target, note } = ROUNDS[round];
  const stopped = stops.at(round);
  return (
    <div className="play-stage">
      <p className="muted">Round {round + 1} of {ROUNDS.length}</p>
      {running
        ? <p key="run" ref={face} className="play-clock" aria-hidden="true">0.00</p>
        : <p key="rest" className="play-clock">{stopped === undefined ? "0.00" : seconds(stopped)}</p>}
      <p className="play-remark" role="status">
        {stopped === undefined ? note : `${seconds(Math.abs(stopped - target * 1000))}s too ${stopped < target * 1000 ? "early" : "late"}.`}
      </p>
      <button type="button" className={running ? "play-button is-stop" : "play-button"} onClick={press}>
        {running ? "Stop" : stopped === undefined ? "Start the clock" : "Next round"}
      </button>
    </div>
  );
}
