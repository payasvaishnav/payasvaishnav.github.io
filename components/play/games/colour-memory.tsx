"use client";

import { useEffect, useState } from "react";
import { finish, Result, Start, type Outcome } from "../shared";
import { sfx } from "../sound";
import { css, mixColour, NEUTRAL, points, Sliders, type Colour } from "../mixer";

const ROUNDS = 5;
const LOOK_MS = [4000, 3500, 3000, 2500, 2000];

export default function ColourMemory() {
  const [phase, setPhase] = useState<"idle" | "look" | "mix" | "compare" | "over">("idle");
  const [target, setTarget] = useState<Colour>(NEUTRAL);
  const [answer, setAnswer] = useState<Colour>(NEUTRAL);
  const [rounds, setRounds] = useState<{ target: Colour; answer: Colour; score: number }[]>([]);
  const [outcome, setOutcome] = useState<Outcome | null>(null);

  useEffect(() => {
    if (phase !== "look") return;
    const timer = window.setTimeout(() => setPhase("mix"), LOOK_MS[rounds.length]);
    return () => window.clearTimeout(timer);
  }, [phase, rounds.length]);

  function deal() {
    setTarget(mixColour());
    setAnswer(NEUTRAL);
    setPhase("look");
    sfx("pop");
  }

  function begin() {
    setRounds([]);
    setOutcome(null);
    deal();
  }

  function submit() {
    setRounds([...rounds, { target, answer, score: points(target, answer) }]);
    setPhase("compare");
    sfx("good");
  }

  function next() {
    if (rounds.length < ROUNDS) return deal();
    const total = rounds.reduce((sum, round) => sum + round.score, 0);
    setOutcome(finish("colour-memory", Math.round(total * 10) / 10));
    setPhase("over");
  }

  if (phase === "idle") return <Start slug="colour-memory" onStart={begin} />;
  if (phase === "over" && outcome) {
    return (
      <Result slug="colour-memory" outcome={outcome} onAgain={begin}>
        <div className="play-swatches">
          {rounds.map((round, index) => (
            <div key={index}>
              <span style={{ background: css(round.target) }} />
              <span style={{ background: css(round.answer) }} />
              <small>{round.score.toFixed(1)}</small>
            </div>
          ))}
        </div>
        <p>The real colour is on top, yours is below.</p>
      </Result>
    );
  }

  const last = rounds.at(-1);
  const number = phase === "compare" ? rounds.length : rounds.length + 1;
  return (
    <div className="play-stage">
      <p className="muted">Colour {number} of {ROUNDS}</p>
      <div className="play-colour">
        {phase === "look" && <span style={{ background: css(target) }}>Remember this</span>}
        {phase === "mix" && <span style={{ background: css(answer) }} />}
        {phase === "compare" && (
          <>
            <span style={{ background: css(target) }}>Real</span>
            <span style={{ background: css(answer) }}>Yours</span>
          </>
        )}
      </div>
      {phase === "mix" && (
        <>
          <Sliders value={answer} onChange={setAnswer} />
          <button type="button" className="play-button" onClick={submit}>That&apos;s it</button>
        </>
      )}
      {phase === "compare" && last && (
        <>
          <p className="play-remark" role="status"><b>{last.score.toFixed(1)}</b> out of 10</p>
          <button type="button" className="play-button" onClick={next}>
            {rounds.length < ROUNDS ? "Next colour" : "See the result"}
          </button>
        </>
      )}
    </div>
  );
}
