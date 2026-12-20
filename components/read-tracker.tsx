"use client";

import { useEffect, useSyncExternalStore } from "react";

const STORAGE_KEY = "read-posts";
const CHANGE_EVENT = "read-posts-change";

function readList(raw: string | null): string[] {
  try {
    const parsed = JSON.parse(raw ?? "[]");
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

function subscribe(onChange: () => void) {
  const handler = () => {
    refresh();
    onChange();
  };
  window.addEventListener("storage", handler);
  window.addEventListener(CHANGE_EVENT, handler);
  return () => {
    window.removeEventListener("storage", handler);
    window.removeEventListener(CHANGE_EVENT, handler);
  };
}

// Read storage once and reuse it; only re-read when a read-posts event fires.
let cached: string | null = null;

function refresh() {
  cached = null;
}

const getSnapshot = () => {
  if (cached === null) {
    try {
      cached = window.localStorage.getItem(STORAGE_KEY) ?? "[]";
    } catch {
      cached = "[]";
    }
  }
  return cached;
};
// null while rendering on the server / hydrating, so no dot is in the static HTML.
const getServerSnapshot = (): string | null => null;

/** Remembers, in this browser only, that the visitor opened this post. */
export function MarkRead({ slug }: { slug: string }) {
  useEffect(() => {
    try {
      const list = readList(window.localStorage.getItem(STORAGE_KEY));
      if (list.includes(slug)) return;
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify([...list, slug]));
      window.dispatchEvent(new Event(CHANGE_EVENT));
    } catch {
      // storage unavailable (private mode): dots just stay on
    }
  }, [slug]);

  return null;
}

/** A small green dot next to posts this browser has already opened (visited). */
export function ReadDot({ slug }: { slug: string }) {
  const raw = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  if (raw === null || !readList(raw).includes(slug)) return null;
  return <span className="read-dot" role="img" aria-label="Visited" title="Visited" />;
}
