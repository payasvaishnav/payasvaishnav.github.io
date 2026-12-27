import { useSyncExternalStore } from "react";

// Reading preferences, kept in this browser only. Each one is mirrored to a
// data attribute on <html>, which is what the CSS reads. The theme-init script
// in app/layout.tsx restores size, font and spacing before first paint.

export type ReadingSettings = {
  size: number;
  font: "default" | "readable";
  spacing: "default" | "wide";
  /** Focus mode only: fade every paragraph but the current one. */
  dim: boolean;
  /** Focus mode only: hide images and diagrams. */
  textOnly: boolean;
};

export const MAX_SIZE = 4;
export const DEFAULTS: ReadingSettings = {
  size: 1,
  font: "default",
  spacing: "default",
  dim: false,
  textOnly: false,
};

const KEYS = {
  size: "read-size",
  font: "read-font",
  spacing: "read-spacing",
  dim: "focus-dim",
  textOnly: "focus-text-only",
} as const;

let current: ReadingSettings | null = null;
const listeners = new Set<() => void>();

function load(): ReadingSettings {
  try {
    const get = (key: keyof typeof KEYS) => window.localStorage.getItem(KEYS[key]);
    const size = get("size");
    return {
      size: size && /^[0-4]$/.test(size) ? Number(size) : DEFAULTS.size,
      font: get("font") === "readable" ? "readable" : "default",
      spacing: get("spacing") === "wide" ? "wide" : "default",
      dim: get("dim") === "true",
      textOnly: get("textOnly") === "true",
    };
  } catch {
    return DEFAULTS; // storage unavailable (private mode)
  }
}

const getSnapshot = () => (current ??= load());
const getServerSnapshot = () => DEFAULTS;

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  return () => {
    listeners.delete(onChange);
  };
}

export function updateSettings(patch: Partial<ReadingSettings>) {
  const next = { ...getSnapshot(), ...patch };
  current = next;

  const root = document.documentElement.dataset;
  root.readSize = String(next.size);
  root.readFont = next.font;
  root.readSpacing = next.spacing;

  try {
    for (const key of Object.keys(KEYS) as (keyof typeof KEYS)[]) {
      window.localStorage.setItem(KEYS[key], String(next[key]));
    }
  } catch {
    // Not remembered, but still applied to this page.
  }
  listeners.forEach((listener) => listener());
}

export function useReadingSettings() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
