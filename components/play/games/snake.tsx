"use client";

import { useCallback, useState } from "react";
import SnakeBoard from "@/components/terminal/snake";
import { sfx } from "../sound";
import { finish, Result, Start, type Outcome } from "../shared";
import "@/components/terminal/terminal.css";

const munch = () => sfx("good");

export default function Snake() {
  const [phase, setPhase] = useState<"idle" | "play" | "over">("idle");
  const [outcome, setOutcome] = useState<Outcome | null>(null);

  const done = useCallback((score: number) => {
    setOutcome(finish("snake", score));
    setPhase("over");
  }, []);

  if (phase === "play") {
    return (
      <div className="play-snake">
        <SnakeBoard onDone={done} onEat={munch} cartoon />
      </div>
    );
  }
  if (phase === "over" && outcome) {
    return <Result slug="snake" outcome={outcome} onAgain={() => setPhase("play")} />;
  }
  return <Start slug="snake" onStart={() => setPhase("play")} />;
}
