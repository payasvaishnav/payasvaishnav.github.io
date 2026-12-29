"use client";

import { useState } from "react";
import { finish, Result, Start, type Outcome } from "../shared";
import { sfx } from "../sound";
import { scatter } from "../random";

const COLUMNS = 6;
const CELLS = COLUMNS * 5;

export default function MonkeyTest() {
  const [cells, setCells] = useState<number[]>([]);
  const [next, setNext] = useState(0);
  const [best, setBest] = useState(0);
  const [missed, setMissed] = useState<number | null>(null);
  const [outcome, setOutcome] = useState<Outcome | null>(null);

  function deal(count: number) {
    setCells(scatter(count, CELLS)); // cells[i] is where the number i + 1 sits
    setNext(0);
    setMissed(null);
  }

  function begin() {
    setBest(0);
    setOutcome(null);
    deal(4);
  }

  function tap(cell: number) {
    if (missed !== null) return;
    if (cells[next] !== cell) {
      setMissed(cell);
      sfx("bad");
      return;
    }
    if (next + 1 < cells.length) {
      setNext(next + 1);
      sfx("pop");
      return;
    }
    sfx("good");
    const cleared = Math.max(best, cells.length);
    setBest(cleared);
    if (cells.length === CELLS) setOutcome(finish("monkey-test", cleared));
    else deal(cells.length + 1);
  }

  if (cells.length === 0) return <Start slug="monkey-test" onStart={begin} />;
  if (outcome) {
    return (
      <Result slug="monkey-test" outcome={outcome} onAgain={begin}>
        <p>In a well-known 2007 study, a young chimp named Ayumu beat university students when the numbers only flashed for a moment.</p>
      </Result>
    );
  }

  const hidden = next > 0 && missed === null;
  return (
    <div className="play-stage">
      <div className="play-versus">
        <span>Numbers <b>{cells.length}</b></span>
        <span>Best so far <b>{best}</b></span>
      </div>
      <div className="play-monkey" style={{ gridTemplateColumns: `repeat(${COLUMNS}, 1fr)` }}>
        {Array.from({ length: CELLS }, (_, cell) => {
          const number = cells.indexOf(cell);
          if (number < next) return <span key={cell} />;
          return (
            <button
              key={cell}
              type="button"
              className={missed === cell ? "is-wrong" : missed !== null && number === next ? "is-right" : ""}
              aria-label={hidden ? `Hidden, row ${Math.floor(cell / COLUMNS) + 1} column ${(cell % COLUMNS) + 1}` : `${number + 1}`}
              // pointerdown keeps up with fast fingers; click covers the keyboard
              onPointerDown={() => tap(cell)}
              onClick={(event) => { if (event.detail === 0) tap(cell); }}
            >
              {hidden ? "" : number + 1}
            </button>
          );
        })}
      </div>
      <div className="play-below" role="status">
        {missed !== null && (
          <>
            <span>That was {cells.indexOf(missed) + 1}, not {next + 1}.</span>
            <button
              type="button"
              className="play-button"
              onClick={() => setOutcome(finish("monkey-test", best))}
            >
              See my score
            </button>
          </>
        )}
      </div>
    </div>
  );
}
