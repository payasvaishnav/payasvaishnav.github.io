"use client";

import type { ReactNode } from "react";
import { beats, getGame, rankOf, starsOf } from "@/lib/games";
import Art from "./art";
import { useChallenge } from "./challenge";
import ChallengeBanner from "./challenge-banner";
import Confetti from "./confetti";
import { saveScore } from "./scores";
import SharePanel from "./share-panel";
import { sfx } from "./sound";
import Stars from "./stars";
import Working from "./working";

export type Outcome = { score: number; record: boolean };

/** Saves the score and returns what the result screen needs. Call once, when a game ends. */
export function finish(slug: string, score: number): Outcome {
  const record = saveScore(slug, score);
  sfx(record || starsOf(getGame(slug)!, score) >= 2 ? "win" : "lose");
  return { score, record };
}

/** True while the visitor is typing somewhere, such as the search box or the terminal. */
export function isTyping(event: KeyboardEvent) {
  const target = event.target as HTMLElement | null;
  return Boolean(target && (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)));
}

/** True when a key press belongs to a focused link or button, not to the game. */
export function isOnControl(event: KeyboardEvent) {
  return isTyping(event) || Boolean((event.target as HTMLElement | null)?.closest?.("a, button"));
}

/** The first screen of a game: who, how, and a way in. */
export function Intro({ slug, art, children }: { slug: string; /** Shown instead of the game's drawing. */ art?: ReactNode; children: ReactNode }) {
  return (
    <div className="play-stage is-bright is-intro">
      <ChallengeBanner slug={slug} />
      {art ?? <Art slug={slug} className="is-big" />}
      <p className="play-how">{getGame(slug)!.how}</p>
      {children}
    </div>
  );
}

export function Start({ slug, onStart, children = "Play!" }: { slug: string; onStart: () => void; children?: ReactNode }) {
  return (
    <Intro slug={slug}>
      <button type="button" className="play-button is-large" onClick={onStart}>{children}</button>
    </Intro>
  );
}

export function Result({ slug, outcome, onAgain, label, children }: {
  slug: string;
  outcome: Outcome;
  onAgain: () => void;
  /** Shown after the title on the card, such as the quiz topic. */
  label?: string;
  children?: ReactNode;
}) {
  const challenge = useChallenge();
  const game = getGame(slug)!;
  const again = () => {
    window.scrollTo({ top: 0 }); // the share card may have scrolled the game away
    onAgain();
  };
  const won = challenge !== null && beats(game, outcome.score, challenge.score);
  const tied = challenge?.score === outcome.score;
  return (
    <div className="play-stage is-bright">
      {(outcome.record || won) && <Confetti />}
      <div className="play-verdict" role="status">
        <p className="play-rank">{rankOf(game, outcome.score)}</p>
        <Stars game={game} score={outcome.score} />
        <p className="play-score">{game.format(outcome.score)}</p>
        {outcome.record && <p className="play-sticker">New best!</p>}
        {challenge && (
          <p className="play-versus-line">
            {won ? `You beat ${challenge.name}! Send it back.`
              : tied ? `A tie with ${challenge.name}. Unacceptable. Go again.`
                : `${challenge.name} still leads with ${game.format(challenge.score)}.`}
          </p>
        )}
      </div>
      {children && <div className="play-notes">{children}</div>}
      <p className="play-while"><Working /> AI still busy? One more.</p>
      <button type="button" className="play-button" onClick={again}>Play again</button>
      <SharePanel slug={slug} score={outcome.score} label={label} />
    </div>
  );
}
