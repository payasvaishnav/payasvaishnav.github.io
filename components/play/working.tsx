"use client";

import { useEffect, useState } from "react";

const WORDS = [
  "Enchanting", "Mesmerizing", "Pondering", "Percolating", "Moonwalking", "Simmering",
  "Conjuring", "Noodling", "Marinating", "Discombobulating", "Combobulating", "Vibing",
];

/** The line an AI shows while it works, with a new word every few seconds. */
export default function Working() {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => setIndex((now) => (now + 1) % WORDS.length), 2600);
    return () => clearInterval(timer);
  }, []);

  return (
    <span className="play-working" aria-hidden="true">
      <i>✻</i> <span key={index}>{WORDS[index]}…</span>
    </span>
  );
}
