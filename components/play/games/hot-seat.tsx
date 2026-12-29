"use client";

import { useEffect, useRef, useState } from "react";
import { getGame } from "@/lib/games";
import Art from "../art";
import { scatter } from "../random";
import { finish, Intro, Result, type Outcome } from "../shared";
import { sfx } from "../sound";
import { TOPICS, type Topic } from "./questions";

const COUNT = 15;
const SAFE_EVERY = 5;
const STARTS = [0, 3, 9]; // where each tier begins: 3 easy, 6 medium, 6 hard
const SIZES = [3, 6, 6];
const SECONDS = [30, 45, 60]; // by tier
const SEEN_KEY = "play-quiz-seen";
const LETTERS = ["A", "B", "C", "D"];
const HOST = [
  ["Welcome! An easy one to warm up the chair.", "Too easy. I'm almost embarrassed.", "My grandmother would know this. She's an owl too.", "Quick, before you overthink it.", "Get this one and your money is safe."],
  ["Now we sit up straight.", "The lights just got warmer, didn't they?", "Take a sip of water. I'll wait. The clock won't.", "Your friends are watching. Probably.", "Get this one and all of it is safe."],
  ["Everyone stops breathing about here.", "I looked this one up myself.", "Your palms are sweating. I can tell.", "One more after this. No pressure. Huge pressure.", "The last one. This is the one they'll talk about."],
];

type Lifeline = "half" | "crowd" | "call" | "flip";
const LIFELINES: { id: Lifeline; label: string; icon: string }[] = [
  { id: "half", label: "50:50", icon: "✂️" },
  { id: "crowd", label: "Ask the crowd", icon: "📊" },
  { id: "call", label: "Call the monkey", icon: "📞" },
  { id: "flip", label: "New question", icon: "🔄" },
];

type Card = { text: string; options: string[]; right: number };
type Phase = "ask" | "sure" | "locked" | "right" | "wrong" | "late";

/** The prize for getting through this many questions, in the player's own currency. */
const money = (step: number) => getGame("hot-seat")!.format(step);
const deadline = (seconds: number) => Date.now() + seconds * 1000;
const tierOf = (index: number) => (index >= STARTS[2] ? 2 : index >= STARTS[1] ? 1 : 0);

/** Where a wrong answer drops you: the last safe point you passed. */
const safeAt = (index: number) => Math.floor(index / SAFE_EVERY) * SAFE_EVERY;

function readSeen(): string[] {
  try {
    const seen = JSON.parse(window.localStorage.getItem(SEEN_KEY) ?? "[]");
    return Array.isArray(seen) ? seen : [];
  } catch {
    return [];
  }
}

/** The questions for each tier and a spare for the flip, preferring ones not seen lately. */
function deal(topic: Topic): Card[][] {
  const seen = readSeen();
  return topic.tiers.map((questions, tier) => {
    const mixed = scatter(questions.length, questions.length).map((index) => questions[index]);
    const fresh = mixed.filter(([text]) => !seen.includes(text));
    const stale = mixed.filter(([text]) => seen.includes(text));
    return [...fresh, ...stale].slice(0, SIZES[tier] + 1).map(([text, ...answers]) => {
      const order = scatter(4, 4);
      return { text, options: order.map((index) => answers[index]), right: order.indexOf(0) };
    });
  });
}

function remember(text: string) {
  try {
    const seen = [...readSeen().filter((entry) => entry !== text), text];
    window.localStorage.setItem(SEEN_KEY, JSON.stringify(seen.slice(-45)));
  } catch {
    // storage unavailable: questions may repeat
  }
}

/** The crowd knows easy things well and hard things badly. */
function askCrowd(card: Card, tier: number, hidden: number[]) {
  const trust = [70, 45, 24][tier];
  const weights = card.options.map((_, index) =>
    hidden.includes(index) ? 0 : Math.random() * 30 + 4 + (index === card.right ? trust : 0));
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  const shares = weights.map((weight) => Math.round((weight / total) * 100));
  shares[card.right] += 100 - shares.reduce((sum, share) => sum + share, 0);
  return shares;
}

function callMonkey(card: Card, tier: number, hidden: number[]) {
  const knows = Math.random() < [0.95, 0.75, 0.55][tier];
  const others = card.options.map((_, index) => index).filter((index) => index !== card.right && !hidden.includes(index));
  const pick = knows ? card.right : others[Math.floor(Math.random() * others.length)];
  const mood = [
    "Easy! It's",
    "Hmm, I read this on a banana once. I think it's",
    "Honestly? No idea. My gut says",
  ][tier];
  return `🐵 "${mood} ${LETTERS[pick]}, ${card.options[pick]}."`;
}

export default function HotSeat() {
  const [cards, setCards] = useState<Card[][] | null>(null);
  const [topic, setTopic] = useState<Topic>(TOPICS[0]);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState<number | null>(null); // the question that was swapped
  const [phase, setPhase] = useState<Phase>("ask");
  const [pick, setPick] = useState<number | null>(null);
  const [used, setUsed] = useState<Lifeline[]>([]);
  const [hidden, setHidden] = useState<number[]>([]);
  const [crowd, setCrowd] = useState<number[] | null>(null);
  const [call, setCall] = useState("");
  const [left, setLeft] = useState(SECONDS[0]);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const endsAt = useRef(0);

  const tier = tierOf(index);
  const card = cards?.[tier][flipped === index ? SIZES[tier] : index - STARTS[tier]];
  const playing = cards !== null && outcome === null;
  const thinking = playing && (phase === "ask" || phase === "sure");

  useEffect(() => {
    if (card && playing) remember(card.text);
  }, [card, playing]);

  useEffect(() => {
    if (!thinking) return;
    let shown = Infinity;
    const timer = window.setInterval(() => {
      const seconds = Math.max(Math.ceil((endsAt.current - Date.now()) / 1000), 0);
      if (seconds === shown) return;
      shown = seconds;
      setLeft(seconds);
      sfx(seconds <= 10 ? "tick" : "heart");
      if (seconds === 0) {
        window.clearInterval(timer);
        sfx("bad");
        setPhase("late");
      }
    }, 100);
    return () => window.clearInterval(timer);
  }, [thinking, index, flipped]);

  // Make them sweat before the answer.
  useEffect(() => {
    if (phase !== "locked" || !card) return;
    sfx("drumroll");
    const timer = window.setTimeout(() => {
      const right = pick === card.right;
      sfx(right ? "win" : "bad");
      setPhase(right ? "right" : "wrong");
    }, 1700);
    return () => window.clearTimeout(timer);
  }, [phase, pick, card]);

  function ask(next: number) {
    const seconds = SECONDS[tierOf(next)];
    endsAt.current = deadline(seconds);
    setLeft(seconds);
    setIndex(next);
    setPhase("ask");
    setPick(null);
    setHidden([]);
    setCrowd(null);
    setCall("");
  }

  function begin(chosen: Topic) {
    setTopic(chosen);
    setCards(deal(chosen));
    setOutcome(null);
    setUsed([]);
    setFlipped(null);
    ask(0);
  }

  function spendLifeline(id: Lifeline) {
    if (!card || used.includes(id) || !thinking) return;
    sfx("good");
    setUsed([...used, id]);
    if (id === "half") {
      const wrong = [0, 1, 2, 3].filter((option) => option !== card.right);
      const [kept] = scatter(1, wrong.length).map((at) => wrong[at]);
      setHidden(wrong.filter((option) => option !== kept));
      setCrowd(null);
      setPick(null);
      setPhase("ask");
    } else if (id === "crowd") {
      setCrowd(askCrowd(card, tier, hidden));
    } else if (id === "call") {
      setCall(callMonkey(card, tier, hidden));
    } else {
      setFlipped(index);
      ask(index);
    }
  }

  const end = (step: number) => setOutcome(finish("hot-seat", step));

  if (!cards || !card) {
    return (
      <Intro slug="hot-seat">
        <div className="quiz-topics">
          {TOPICS.map((choice) => (
            <button key={choice.id} type="button" className="play-button" onClick={() => begin(choice)}>
              <span aria-hidden="true">{choice.icon}</span> {choice.name}
            </button>
          ))}
        </div>
      </Intro>
    );
  }
  if (outcome) {
    return (
      <Result slug="hot-seat" outcome={outcome} label={topic.name} onAgain={() => { setCards(null); setOutcome(null); }}>
        <p>
          {outcome.score === COUNT ? "The top prize! It's pretend money, but the bragging is real."
            : outcome.score === 0 ? "You leave with nothing but the memory of a warm chair."
              : "It's pretend money, so please don't quit your job."}
        </p>
      </Result>
    );
  }

  const done = phase === "right" || phase === "wrong" || phase === "late";
  const line = phase === "sure" ? `${LETTERS[pick!]}, ${card.options[pick!]}. Sure? Shall I lock it?`
    : phase === "locked" ? "Locked. Let's see..."
      : phase === "right" ? (index === COUNT - 1 ? `${money(COUNT)}! You did it!` : `Correct! You have ${money(index + 1)}.`)
        : phase === "wrong" ? `Oh no. It was ${LETTERS[card.right]}, ${card.options[card.right]}.`
          : phase === "late" ? `Time's up! It was ${LETTERS[card.right]}, ${card.options[card.right]}.`
            : HOST[Math.floor(index / SAFE_EVERY)][index % SAFE_EVERY];

  return (
    <div className="play-stage quiz">
      <div className="quiz-top">
        <span>{topic.icon} {index + 1} of {COUNT}</span>
        <b>for {money(index + 1)}</b>
        <span className={left <= 10 && thinking ? "quiz-clock is-low" : "quiz-clock"} aria-label={`${left} seconds left`}>{left}</span>
      </div>
      <div className="quiz-ladder" aria-hidden="true">
        {Array.from({ length: COUNT }, (_, step) => (
          <i
            key={step}
            title={money(step + 1)}
            className={`${step < index || (step === index && phase === "right") ? "is-won" : step === index ? "is-now" : ""}${step === 4 || step === 9 || step === 14 ? " is-safe" : ""}`}
          />
        ))}
      </div>
      <div className="quiz-host">
        <Art slug="hot-seat" />
        <p role="status">{line}</p>
      </div>
      <p className="quiz-question">{card.text}</p>
      <div className="quiz-options">
        {card.options.map((option, at) => {
          const state = done && at === card.right ? "is-right"
            : phase === "wrong" && at === pick ? "is-wrong"
              : at === pick && !done ? (phase === "locked" ? "is-locked" : "is-picked") : "";
          return (
            <button
              key={option}
              type="button"
              className={state}
              disabled={!thinking || hidden.includes(at)}
              onClick={() => {
                sfx("pop");
                setPick(at);
                setPhase("sure");
              }}
            >
              {crowd && <span className="quiz-crowd" style={{ width: `${crowd[at]}%` }} />}
              <b>{LETTERS[at]}</b>
              <span>{hidden.includes(at) ? "" : option}</span>
              {crowd && <small>{crowd[at]}%</small>}
            </button>
          );
        })}
      </div>
      {call && !done && <p className="quiz-call">{call}</p>}
      <div className="quiz-actions">
        {phase === "sure" && (
          <button type="button" className="play-button is-hot" onClick={() => setPhase("locked")}>🔒 Lock it</button>
        )}
        {phase === "right" && index < COUNT - 1 && (
          <button type="button" className="play-button is-hot" onClick={() => ask(index + 1)}>Next, for {money(index + 2)}</button>
        )}
        {phase === "right" && index === COUNT - 1 && (
          <button type="button" className="play-button is-hot" onClick={() => end(COUNT)}>Collect it!</button>
        )}
        {(phase === "wrong" || phase === "late") && (
          <button type="button" className="play-button is-hot" onClick={() => end(safeAt(index))}>Leave with {money(safeAt(index))}</button>
        )}
        {phase === "ask" && index > 0 && (
          <button type="button" className="play-button is-quiet" onClick={() => end(index)}>Walk away with {money(index)}</button>
        )}
      </div>
      <div className="quiz-lifelines">
        {LIFELINES.map(({ id, label, icon }) => (
          <button key={id} type="button" disabled={used.includes(id) || !thinking} className={used.includes(id) ? "is-used" : ""} onClick={() => spendLifeline(id)}>
            <span aria-hidden="true">{icon}</span> {label}
          </button>
        ))}
      </div>
    </div>
  );
}
