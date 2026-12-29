"use client";

import { useState } from "react";
import { DAILY, rankOf } from "@/lib/games";
import { useChallenge } from "./challenge";
import Confetti from "./confetti";
import { ROUND_KINDS } from "./daily-rounds";
import { ROUNDS, roundsFor, saveRound, useDaily, useToday, type Kind } from "./daily-store";
import { seeded } from "./random";
import SharePanel from "./share-panel";
import { Start } from "./shared";
import { sfx } from "./sound";

const square = (score: number) => (score >= 80 ? "🟩" : score >= 50 ? "🟨" : "🟥");
const cheer = (score: number) =>
  score >= 95 ? "Basically perfect!" : score >= 80 ? "Oh, you're good." : score >= 50 ? "Not bad at all." : score > 0 ? "Well, that happened." : "We don't talk about this one.";

export default function Daily() {
  const today = useToday();
  // Fixed once play starts, so midnight cannot swap the rounds halfway.
  const [started, setStarted] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const current = useDaily(today);
  // Unless today was already begun in another tab: then this one is out of date.
  const stale = started !== null && today === started + 1 && current.scores.length > 0;
  const day = started === null || stale ? today : started;
  const { scores, streak, done } = useDaily(day);
  const challenge = useChallenge();
  const kinds = roundsFor(day);

  if (day === 0) return <div className="play-stage is-bright" />;

  if (done && (!playing || stale)) {
    return <Finished day={day} kinds={kinds} scores={scores} streak={streak} challenge={challenge?.day === day ? challenge : null} />;
  }

  if (started === null || stale) {
    return (
      <Start slug="daily" onStart={() => { setStarted(today); setPlaying(true); }}>
        {scores.length ? `Carry on with round ${scores.length + 1}` : `Play challenge #${day}`}
      </Start>
    );
  }

  return (
    <Rounds
      key={day}
      day={day}
      kinds={kinds}
      first={scores.length}
      onEnd={() => setPlaying(false)}
    />
  );
}

function Rounds({ day, kinds, first, onEnd }: { day: number; kinds: Kind[]; first: number; onEnd: () => void }) {
  const [index, setIndex] = useState(first);
  const [phase, setPhase] = useState<"intro" | "play" | "scored">("intro");
  const [last, setLast] = useState({ score: 0, note: "" });
  const { title, how, Play } = ROUND_KINDS[kinds[index]];

  if (phase === "play") {
    return (
      <Play
        random={() => seeded(day * 7919 + index + 1)}
        onDone={(raw, note) => {
          const score = Math.round(Math.max(0, Math.min(100, raw)));
          saveRound(day, score);
          sfx(score >= 50 ? "win" : "lose");
          setLast({ score, note });
          setPhase("scored");
        }}
      />
    );
  }

  return (
    <div className="play-stage is-bright">
      <p className="play-rank">Round {index + 1} of {ROUNDS}</p>
      {phase === "intro" ? (
        <>
          <p className="play-score">{title}</p>
          <p className="play-notes">{how}</p>
          <button type="button" className="play-button is-large" onClick={() => setPhase("play")}>Go!</button>
        </>
      ) : (
        <>
          <p className="play-score" role="status">{last.score} points</p>
          <p className="play-notes">{cheer(last.score)} {last.note}</p>
          <button
            type="button"
            className="play-button is-large"
            onClick={() => {
              if (index + 1 === ROUNDS) return onEnd();
              setIndex(index + 1);
              setPhase("intro");
            }}
          >
            {index + 1 === ROUNDS ? "See my score" : "Next round"}
          </button>
        </>
      )}
    </div>
  );
}

function Finished({ day, kinds, scores, streak, challenge }: {
  day: number;
  kinds: Kind[];
  scores: number[];
  streak: number;
  challenge: { score: number; name: string } | null;
}) {
  const total = scores.reduce((sum, score) => sum + score, 0);
  const won = challenge !== null && total > challenge.score;
  return (
    <div className="play-stage is-bright">
      {(won || total >= 220) && <Confetti />}
      <div className="play-verdict">
        <p className="play-rank">{rankOf(DAILY, total)}</p>
        <p className="play-score">{DAILY.format(total)}</p>
        {streak > 1 && <p className="play-sticker">🔥 {streak} days in a row</p>}
        {challenge && (
          <p className="play-versus-line">
            {won ? `You beat ${challenge.name}! Tell them.`
              : total === challenge.score ? `A dead heat with ${challenge.name}!`
                : `${challenge.name} wins today with ${challenge.score}. Revenge tomorrow.`}
          </p>
        )}
      </div>
      <ul className="play-rounds">
        {kinds.map((kind, index) => (
          <li key={kind}><span>{square(scores[index])} {ROUND_KINDS[kind].title}</span> <b>{scores[index]}</b></li>
        ))}
      </ul>
      <SharePanel slug="daily" score={total} day={day} extra={`#${day} ${scores.map(square).join("")}`} />
      <p className="play-notes">New rounds at midnight. Come back to keep your streak.</p>
    </div>
  );
}
