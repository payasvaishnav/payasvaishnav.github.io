"use client";

import { useEffect, useRef, useState } from "react";
import Art from "../art";
import { scatter } from "../random";
import { finish, Result, Start, type Outcome } from "../shared";
import { sfx } from "../sound";

const SECONDS = 30;
const FINISH_WPM = 90; // the right edge of the track
const RIVALS = [
  { slug: "snake", name: "the snake", wpm: 20 },
  { slug: "monkey-test", name: "the monkey", wpm: 40 },
  { slug: "quick-tap", name: "the lightning bolt", wpm: 70 },
];

// Lowercase and no punctuation, so phones are not at a disadvantage.
const LINES = [
  "the monkey stole my phone and ordered forty bananas",
  "never race a rickshaw that has already grown wings",
  "my chai went cold while i was typing this sentence",
  "the yeti only wanted a hug but nobody stayed to ask",
  "a snake walked into a bar and nobody asked how",
  "please do not feed the keyboard after midnight",
  "i put my alarm on snooze and it put me on mute",
  "the samosa was hot but my patience was not cool",
  "someone replaced my homework with a very good drawing",
  "the lift is broken so the pigeons are taking the stairs",
  "my grandmother types faster than all of us with one finger",
  "seven tiny penguins opened a very serious bank",
  "the tabla started it and the ukulele finished it",
  "do not trust a cat that offers to help with your taxes",
  "the wifi went out and we had to learn our names again",
  "an owl in a bow tie just asked me if i was sure",
  "the moon called and it wants its cheese back by friday",
  "he said five minutes and then he put his shoes back in the box",
];

const countRight = (typed: string, line: string) =>
  [...typed].filter((letter, index) => letter === line[index]).length;

export default function FastFingers() {
  const [lines, setLines] = useState<string[]>([]);
  const [at, setAt] = useState(0);
  const [typed, setTyped] = useState("");
  const [past, setPast] = useState({ right: 0, total: 0 });
  const [running, setRunning] = useState(false);
  const [gone, setGone] = useState(0); // seconds since the first key
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [accuracy, setAccuracy] = useState(100);
  const startedAt = useRef(0);

  const line = lines.length ? lines[at % lines.length] : "";
  const right = past.right + countRight(typed, line);
  const total = past.total + typed.length;

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => {
      const seconds = (performance.now() - startedAt.current) / 1000;
      setGone(Math.min(seconds, SECONDS));
      if (seconds < SECONDS) return;
      window.clearInterval(timer);
      setRunning(false);
      setAccuracy(total ? Math.round((right / total) * 100) : 0);
      setOutcome(finish("fast-fingers", Math.round((right / 5) * (60 / SECONDS)))); // a "word" is five letters
    }, 100);
    return () => window.clearInterval(timer);
  }, [running, right, total]);

  function begin() {
    setLines(scatter(LINES.length, LINES.length).map((index) => LINES[index]));
    setAt(0);
    setTyped("");
    setPast({ right: 0, total: 0 });
    setGone(0);
    setRunning(false);
    setOutcome(null);
  }

  function type(raw: string) {
    // One new letter at a time (a word at most, for swipe keyboards), so pasting does not work.
    const value = raw.toLowerCase().slice(0, line.length);
    if (value.length > typed.length + 14) return;
    if (!running) {
      startedAt.current = performance.now();
      setRunning(true);
    }
    if (value.length < line.length) {
      if (value.length > typed.length) sfx(value.at(-1) === line[value.length - 1] ? "pop" : "tick");
      setTyped(value);
      return;
    }
    sfx("good");
    setPast({ right: past.right + countRight(value, line), total: past.total + line.length });
    setTyped("");
    setAt(at + 1);
  }

  if (lines.length === 0) return <Start slug="fast-fingers" onStart={begin} />;
  if (outcome) {
    const beaten = RIVALS.filter((rival) => outcome.score > rival.wpm).at(-1);
    return (
      <Result slug="fast-fingers" outcome={outcome} onAgain={begin}>
        <p>
          {accuracy}% accurate. {beaten ? `You outran ${beaten.name}!` : "Even the snake got there first, and it has no fingers."}
        </p>
        <p>Around 40 words a minute is typical on a keyboard.</p>
      </Result>
    );
  }

  const wpm = gone > 1 ? Math.round((right / 5) * (60 / gone)) : 0;
  const whole = (FINISH_WPM * 5 * SECONDS) / 60; // letters from start to finish
  const place = (letters: number) => `${Math.min(letters / whole, 1) * 100}%`;

  return (
    <div className="play-stage">
      <div className="play-versus">
        <span>Speed <b>{wpm}</b> wpm</span>
        <span>Time <b>{Math.ceil(SECONDS - gone)}</b></span>
      </div>
      <div className="type-track" aria-hidden="true">
        <div className="is-you"><span style={{ left: place(right) }}><Art slug="fast-fingers" /></span></div>
        {RIVALS.map(({ slug, wpm: pace }) => (
          <div key={slug}><span style={{ left: place((pace * 5 * gone) / 60) }}><Art slug={slug} /></span></div>
        ))}
      </div>
      <div className="type-box">
        <p aria-hidden="true">
          {[...line].map((letter, index) => (
            <span
              key={index}
              className={index === typed.length ? "is-next" : index > typed.length ? "" : typed[index] === letter ? "is-right" : "is-wrong"}
            >
              {letter}
            </span>
          ))}
        </p>
        <input
          type="text"
          value={typed}
          autoFocus
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="none"
          spellCheck={false}
          aria-label={`Type this: ${line}`}
          onChange={(event) => type(event.target.value)}
          onPaste={(event) => event.preventDefault()}
        />
      </div>
      <p className="play-notes">{running ? `Next: ${lines[(at + 1) % lines.length]}` : "The clock starts with your first letter. Tap the text if nothing happens."}</p>
    </div>
  );
}
