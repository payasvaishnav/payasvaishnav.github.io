"use client";

import { useSyncExternalStore } from "react";
import { GAMES, getGame, starsOf } from "@/lib/games";

// Snake shares its best score with the one in the terminal.
const keyFor = (slug: string) => (slug === "snake" ? "snake-best" : `play-best-${slug}`);

const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

function read(slug: string): number | null {
  try {
    const value = window.localStorage.getItem(keyFor(slug));
    return value === null || !Number.isFinite(Number(value)) ? null : Number(value);
  } catch {
    return null;
  }
}

export function useBest(slug: string) {
  return useSyncExternalStore(subscribe, () => read(slug), () => null);
}

/** Every star earned so far. */
export function useStars() {
  return useSyncExternalStore(
    subscribe,
    () => GAMES.reduce((sum, game) => {
      const best = read(game.slug);
      return sum + (best === null ? 0 : starsOf(game, best));
    }, 0),
    () => 0,
  );
}

/** Keeps the score if it is the best so far. Returns true when it beat an earlier one. */
export function saveScore(slug: string, score: number) {
  const best = read(slug);
  const lower = getGame(slug)?.better === "lower";
  if (best === null || (lower ? score < best : score > best)) {
    try {
      window.localStorage.setItem(keyFor(slug), String(score));
    } catch {
      // storage unavailable: no best score
    }
  }
  listeners.forEach((listener) => listener());
  return best !== null && (lower ? score < best : score > best);
}
