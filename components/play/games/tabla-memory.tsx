"use client";

import { useCallback, useEffect, useState } from "react";
import { BOLS } from "@/components/life/sounds";
import { finish, isTyping, Result, Start, type Outcome } from "../shared";
import { bol } from "../sound";

const PADS = Object.keys(BOLS) as (keyof typeof BOLS)[];
const anyPad = () => Math.floor(Math.random() * PADS.length);

export default function TablaMemory() {
  const [pattern, setPattern] = useState<number[]>([]);
  const [phase, setPhase] = useState<"idle" | "listen" | "repeat" | "good" | "over">("idle");
  const [step, setStep] = useState(0);
  const [lit, setLit] = useState<number | null>(null);
  const [outcome, setOutcome] = useState<Outcome | null>(null);

  // Play the pattern, a little faster every round.
  useEffect(() => {
    if (phase !== "listen") return;
    const gap = Math.max(620 - pattern.length * 22, 330);
    const timers = pattern.flatMap((pad, index) => [
      window.setTimeout(() => {
        setLit(pad);
        bol(PADS[pad]);
      }, 600 + index * gap),
      window.setTimeout(() => setLit(null), 600 + index * gap + gap * 0.7),
    ]);
    timers.push(window.setTimeout(() => {
      setStep(0);
      setPhase("repeat");
    }, 600 + pattern.length * gap));
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [phase, pattern]);

  // A short breath before the next, longer pattern.
  useEffect(() => {
    if (phase !== "good") return;
    const timer = window.setTimeout(() => {
      setPattern((current) => [...current, anyPad()]);
      setPhase("listen");
    }, 700);
    return () => window.clearTimeout(timer);
  }, [phase]);

  useEffect(() => {
    if (lit === null || phase === "listen") return;
    const timer = window.setTimeout(() => setLit(null), 160);
    return () => window.clearTimeout(timer);
  }, [lit, phase, step]);

  const hit = useCallback((pad: number) => {
    if (phase !== "repeat") return;
    bol(PADS[pad]);
    setLit(pad);
    if (pattern[step] !== pad) {
      setOutcome(finish("tabla-memory", pattern.length - 1));
      setPhase("over");
    } else if (step + 1 === pattern.length) {
      setStep(step + 1);
      setPhase("good");
    } else {
      setStep(step + 1);
    }
  }, [phase, pattern, step]);

  useEffect(() => {
    if (phase !== "repeat") return;
    const onKeyDown = (event: KeyboardEvent) => {
      const pad = Number(event.key) - 1;
      if (event.repeat || isTyping(event) || !(pad in PADS)) return;
      hit(pad);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [phase, hit]);

  function begin() {
    setOutcome(null);
    setLit(null);
    setPattern([anyPad(), anyPad()]);
    setPhase("listen");
  }

  if (phase === "idle") return <Start slug="tabla-memory" onStart={begin} />;
  if (phase === "over" && outcome) {
    return (
      <Result slug="tabla-memory" outcome={outcome} onAgain={begin}>
        <p>The pattern was <b>{pattern.map((pad) => PADS[pad]).join(" ")}</b>. You slipped on beat {step + 1}.</p>
      </Result>
    );
  }

  return (
    <div className="play-stage">
      <p className="play-remark" role="status">
        {phase === "listen" ? "Listen..." : phase === "good" ? "Yes! One more beat." : `Your turn: ${step} of ${pattern.length}`}
      </p>
      <div className="play-pads">
        {PADS.map((name, pad) => (
          <button
            key={name}
            type="button"
            className={lit === pad ? "is-lit" : ""}
            aria-disabled={phase !== "repeat"}
            onClick={() => hit(pad)}
          >
            {name}
          </button>
        ))}
      </div>
    </div>
  );
}
