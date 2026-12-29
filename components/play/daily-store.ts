"use client";

import { useSyncExternalStore } from "react";
import { seeded } from "./random";

const KEY = "play-daily";
const DAY_MS = 86_400_000;
const FIRST_DAY = Date.UTC(2026, 11, 29);

export const KINDS = ["colour", "time", "odd", "monkey", "tabla"] as const;
export type Kind = (typeof KINDS)[number];
export const ROUNDS = 3;

export type DailyState = { day: number; scores: number[]; streak: number };
const EMPTY: DailyState = { day: 0, scores: [], streak: 0 };

/** Day 1 is 29 December 2026. Uses the visitor's own midnight. */
function calendarDay() {
  const now = new Date();
  return Math.max(Math.round((Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - FIRST_DAY) / DAY_MS) + 1, 1);
}

/** The same three rounds for everyone on the same day. */
export function roundsFor(day: number): Kind[] {
  const random = seeded(day * 7919);
  const kinds = [...KINDS];
  for (let i = 0; i < ROUNDS; i += 1) {
    const j = i + Math.floor(random() * (kinds.length - i));
    [kinds[i], kinds[j]] = [kinds[j], kinds[i]];
  }
  return kinds.slice(0, ROUNDS);
}

const listeners = new Set<() => void>();
let memory: string | null = null; // stands in when storage is blocked

function readRaw() {
  try {
    return window.localStorage.getItem(KEY) ?? memory;
  } catch {
    return memory;
  }
}

function parse(raw: string | null): DailyState {
  try {
    const value = JSON.parse(raw ?? "") as DailyState;
    return Number.isFinite(value.day) && Array.isArray(value.scores) ? { ...EMPTY, ...value } : EMPTY;
  } catch {
    return EMPTY;
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  const timer = window.setInterval(listener, 20_000); // notices midnight
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
    window.clearInterval(timer);
  };
}

/**
 * The day to play. Flying west can turn the date back to a day that is already
 * behind you, so the later one counts until the calendar catches up.
 */
function dayNumber() {
  const day = calendarDay();
  return parse(readRaw()).day === day + 1 ? day + 1 : day;
}

/** Today's number, or 0 before the page has loaded. */
export const useToday = () => useSyncExternalStore(subscribe, dayNumber, () => 0);

/** Progress on `day`, plus the streak if it is still alive. */
export function useDaily(day: number) {
  const saved = parse(useSyncExternalStore(subscribe, readRaw, () => null));
  const scores = saved.day === day ? saved.scores : [];
  const alive = saved.day === day || (saved.day === day - 1 && saved.scores.length === ROUNDS);
  return { scores, streak: alive ? saved.streak : 0, done: scores.length === ROUNDS };
}

/** Saved after every round, so a refresh carries on instead of starting over. */
export function saveRound(day: number, score: number) {
  const saved = parse(readRaw());
  const scores = saved.day === day ? [...saved.scores, score] : [score];
  if (scores.length > ROUNDS) return;
  if (saved.day === day + 1) return; // an old tab finishing yesterday must not undo today
  const kept = saved.day === day || (saved.day === day - 1 && saved.scores.length === ROUNDS) ? saved.streak : 0;
  memory = JSON.stringify({ day, scores, streak: scores.length === ROUNDS ? kept + 1 : kept });
  try {
    window.localStorage.setItem(KEY, memory);
  } catch {
    // storage unavailable: kept for this visit only
  }
  listeners.forEach((listener) => listener());
}
