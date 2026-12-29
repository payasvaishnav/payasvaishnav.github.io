"use client";

import dynamic from "next/dynamic";
import type { ComponentType } from "react";

// Each game is its own chunk, so opening one does not download the others.
const GAMES: Record<string, ComponentType> = {
  "hot-seat": dynamic(() => import("./games/hot-seat")),
  "fast-fingers": dynamic(() => import("./games/fast-fingers")),
  "ten-seconds": dynamic(() => import("./games/ten-seconds")),
  "quick-tap": dynamic(() => import("./games/quick-tap")),
  "colour-memory": dynamic(() => import("./games/colour-memory")),
  "tabla-memory": dynamic(() => import("./games/tabla-memory")),
  "monkey-test": dynamic(() => import("./games/monkey-test")),
  "flying-rickshaw": dynamic(() => import("./games/flying-rickshaw")),
  "grand-prix": dynamic(() => import("./games/grand-prix")),
  "spot-kick": dynamic(() => import("./games/spot-kick")),
  "cricket-smash": dynamic(() => import("./games/cricket-smash")),
  "sky-patrol": dynamic(() => import("./games/sky-patrol")),
  snake: dynamic(() => import("./games/snake")),
  downhill: dynamic(() => import("./games/downhill")),
  stack: dynamic(() => import("./games/stack")),
  "odd-one-out": dynamic(() => import("./games/odd-one-out")),
};

export default function Arcade({ slug }: { slug: string }) {
  const Game = GAMES[slug];
  return <Game />;
}
