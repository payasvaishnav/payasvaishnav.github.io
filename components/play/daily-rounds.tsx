"use client";

import { useEffect, useRef, useState, type ComponentType } from "react";
import { BOLS } from "@/components/life/sounds";
import type { Kind } from "./daily-store";
import { css, mixColour, NEUTRAL, points, Sliders } from "./mixer";
import { makeBoard, OddGrid } from "./odd-grid";
import { scatter, type Random } from "./random";
import { bol, sfx, useEffectsOf, useQuiet } from "./sound";

type RoundProps = {
  /** A fresh copy of today's random numbers for this round. */
  random: () => Random;
  /** Points out of 100, and a word about how it went. */
  onDone: (score: number, note: string) => void;
};

function ColourRound({ random, onDone }: RoundProps) {
  useEffectsOf("colour-memory");
  const [target] = useState(() => mixColour(random()));
  const [answer, setAnswer] = useState(NEUTRAL);
  const [looking, setLooking] = useState(true);

  useEffect(() => {
    const timer = window.setTimeout(() => setLooking(false), 3000);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <div className="play-stage">
      <div className="play-colour">
        <span style={{ background: css(looking ? target : answer) }}>{looking && "Remember me!"}</span>
      </div>
      {!looking && (
        <>
          <Sliders value={answer} onChange={setAnswer} />
          <button
            type="button"
            className="play-button"
            onClick={() => onDone(points(target, answer) * 10, "")}
          >
            That&apos;s it
          </button>
        </>
      )}
    </div>
  );
}

function TimeRound({ random, onDone }: RoundProps) {
  useEffectsOf("ten-seconds");
  useQuiet(); // a beat would make counting easy
  const [target] = useState(() => 4 + Math.floor(random()() * 11) / 2);
  const [running, setRunning] = useState(false);
  const startedAt = useRef(0);

  function press() {
    if (!running) {
      startedAt.current = performance.now();
      setRunning(true);
      return;
    }
    const taken = (performance.now() - startedAt.current) / 1000;
    if (taken < 0.3) return; // a double tap, not a guess
    onDone(100 - Math.max(Math.abs(taken - target) - 0.03, 0) * 60, `You stopped at ${taken.toFixed(2)}s, the target was ${target.toFixed(1)}s.`);
  }

  return (
    <div className="play-stage">
      <p className="play-remark">Stop at exactly</p>
      <p className="play-clock">{target.toFixed(1)}s</p>
      <button type="button" className={running ? "play-button is-large is-stop" : "play-button is-large"} onClick={press}>
        {running ? "Stop!" : "Start the clock"}
      </button>
    </div>
  );
}

const BOARDS = [2, 5, 8, 11, 14, 17];

function OddRound({ random, onDone }: RoundProps) {
  useEffectsOf("odd-one-out");
  const [boards] = useState(() => {
    const today = random();
    return BOARDS.map((level) => makeBoard(level, today));
  });
  const [at, setAt] = useState(0);
  const [misses, setMisses] = useState(0);
  const startedAt = useRef(0);

  useEffect(() => { startedAt.current = performance.now(); }, []);

  function tap(cell: number) {
    if (cell !== boards[at].odd) {
      setMisses(misses + 1);
      sfx("bad");
    } else if (at + 1 < boards.length) {
      setAt(at + 1);
      sfx("good");
    } else {
      const taken = (performance.now() - startedAt.current) / 1000;
      onDone(
        100 - Math.max(taken - 8, 0) * 3 - misses * 8,
        `All ${boards.length} in ${taken.toFixed(1)}s with ${misses} wrong ${misses === 1 ? "tap" : "taps"}.`,
      );
    }
  }

  return (
    <div className="play-stage">
      <div className="play-versus">
        <span>Board <b>{at + 1}/{boards.length}</b></span>
        <span>Wrong <b>{misses}</b></span>
      </div>
      <div key={misses} className={misses ? "play-odd-frame is-shaking" : "play-odd-frame"}>
        <OddGrid board={boards[at]} onTap={tap} />
      </div>
    </div>
  );
}

const COLUMNS = 6;
const CELLS = COLUMNS * 5;
const NUMBERS = 8;

function MonkeyRound({ random, onDone }: RoundProps) {
  useEffectsOf("monkey-test");
  const [cells] = useState(() => scatter(NUMBERS, CELLS, random()));
  const [next, setNext] = useState(0);

  function tap(cell: number) {
    if (cells[next] !== cell) onDone((next / NUMBERS) * 100, `You got ${next} of ${NUMBERS}.`);
    else if (next + 1 === NUMBERS) onDone(100, "Every single one.");
    else {
      setNext(next + 1);
      sfx("pop");
    }
  }

  return (
    <div className="play-stage">
      <p className="play-remark">{next === 0 ? "Take your time. Tap 1 when you're ready." : `Now find ${next + 1}.`}</p>
      <div className="play-monkey" style={{ gridTemplateColumns: `repeat(${COLUMNS}, 1fr)` }}>
        {Array.from({ length: CELLS }, (_, cell) => {
          const number = cells.indexOf(cell);
          return number < next ? <span key={cell} /> : (
            <button
              key={cell}
              type="button"
              aria-label={next ? `Hidden, row ${Math.floor(cell / COLUMNS) + 1} column ${(cell % COLUMNS) + 1}` : `${number + 1}`}
              onClick={() => tap(cell)}
            >
              {next ? "" : number + 1}
            </button>
          );
        })}
      </div>
    </div>
  );
}

const PADS = Object.keys(BOLS) as (keyof typeof BOLS)[];
const BEATS = 6;
const GAP_MS = 560;

function TablaRound({ random, onDone }: RoundProps) {
  useEffectsOf("tabla-memory");
  useQuiet();
  const [pattern] = useState(() => {
    const today = random();
    return Array.from({ length: BEATS }, () => Math.floor(today() * PADS.length));
  });
  const [listening, setListening] = useState(true);
  const [lit, setLit] = useState<number | null>(null);
  const [step, setStep] = useState(0);

  useEffect(() => {
    const timers = pattern.flatMap((pad, index) => [
      window.setTimeout(() => {
        setLit(pad);
        bol(PADS[pad]);
      }, 700 + index * GAP_MS),
      window.setTimeout(() => setLit(null), 700 + (index + 0.7) * GAP_MS),
    ]);
    timers.push(window.setTimeout(() => setListening(false), 700 + pattern.length * GAP_MS));
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [pattern]);

  function hit(pad: number) {
    if (listening) return;
    bol(PADS[pad]);
    if (pad !== pattern[step]) onDone((step / BEATS) * 100, `You got ${step} of ${BEATS} beats.`);
    else if (step + 1 === BEATS) onDone(100, "Every beat.");
    else setStep(step + 1);
  }

  return (
    <div className="play-stage">
      <p className="play-remark" role="status">{listening ? "Listen..." : `Your turn: ${step} of ${BEATS}`}</p>
      <div className="play-pads">
        {PADS.map((name, pad) => (
          <button key={name} type="button" className={lit === pad ? "is-lit" : ""} aria-disabled={listening} onClick={() => hit(pad)}>
            {name}
          </button>
        ))}
      </div>
    </div>
  );
}

export const ROUND_KINDS: Record<Kind, { title: string; how: string; Play: ComponentType<RoundProps> }> = {
  colour: { title: "Match the colour", how: "You see a colour for three seconds. Then mix it again from memory.", Play: ColourRound },
  time: { title: "Feel the time", how: "Start a clock you can't see, and stop it right on the target.", Play: TimeRound },
  odd: { title: "Spot the odd one", how: "Six boards. Tap the square in a different shade, as fast as you can.", Play: OddRound },
  monkey: { title: "Beat the monkey", how: `Remember where ${NUMBERS} numbers are, then tap them in order. One mistake ends it.`, Play: MonkeyRound },
  tabla: { title: "Copy the rhythm", how: `Listen to ${BEATS} beats and play them back. One slip ends it.`, Play: TablaRound },
};
