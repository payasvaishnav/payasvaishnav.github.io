"use client";

import { useSyncExternalStore } from "react";

// A challenge travels in the link itself: ?c=<score>&n=<name>&d=<day, daily only>
export type Challenge = { score: number; name: string; day: number | null };

const NAME_KEY = "play-name";
export const NAME_LIMIT = 16;
const clean = (name: string) => name.replace(/\s+/g, " ").trim().slice(0, NAME_LIMIT);

const listenToHistory = (listener: () => void) => {
  window.addEventListener("popstate", listener);
  return () => window.removeEventListener("popstate", listener);
};

export function useChallenge(): Challenge | null {
  const search = useSyncExternalStore(listenToHistory, () => window.location.search, () => "");
  const query = new URLSearchParams(search);
  const raw = query.get("c");
  const score = Number(raw);
  if (!raw || !Number.isFinite(score) || score < 0 || score > 1e8) return null;
  return { score, name: clean(query.get("n") ?? "") || "Your friend", day: Number(query.get("d")) || null };
}

export function challengeUrl(score: number, name: string, day?: number) {
  const query = new URLSearchParams({ c: String(score) });
  if (clean(name)) query.set("n", clean(name));
  if (day) query.set("d", String(day));
  return `${window.location.origin}${window.location.pathname}?${query}`;
}

export function readName() {
  try {
    return clean(window.localStorage.getItem(NAME_KEY) ?? "");
  } catch {
    return "";
  }
}

export function saveName(name: string) {
  try {
    window.localStorage.setItem(NAME_KEY, clean(name));
  } catch {
    // storage unavailable: asked again next time
  }
}
