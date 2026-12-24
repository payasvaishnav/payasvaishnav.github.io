"use client";

import { useEffect } from "react";

// event.code is the physical key, so it works on any keyboard layout or Caps Lock state.
const KONAMI = [
  "ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown",
  "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight",
  "KeyB", "KeyA",
];
const FLAKES = 70;

function showToast(message: string) {
  const toast = document.createElement("div");
  toast.className = "egg-toast";
  toast.setAttribute("role", "status");
  toast.textContent = message;
  document.body.appendChild(toast);
  window.setTimeout(() => toast.remove(), 3200);
}

export function snowBurst() {
  showToast("You found it. Happy holidays ❄");
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const layer = document.createElement("div");
  layer.className = "egg-snow";
  layer.setAttribute("aria-hidden", "true");
  for (let i = 0; i < FLAKES; i += 1) {
    const flake = document.createElement("span");
    flake.textContent = "❄";
    flake.style.left = `${Math.random() * 100}%`;
    flake.style.fontSize = `${10 + Math.random() * 22}px`;
    flake.style.animationDuration = `${2.5 + Math.random() * 3}s`;
    flake.style.animationDelay = `${Math.random() * 1.5}s`;
    layer.appendChild(flake);
  }
  document.body.appendChild(layer);
  window.setTimeout(() => layer.remove(), 7500);
}

/** Konami code → snow burst. Also a hello in the browser console. */
export default function EasterEggs() {
  useEffect(() => {
    console.log(
      "%cHey, you opened the console 👋%c\nCurious how it's built? Say hi → payasvaishnav.github.io",
      "font-size:15px;font-weight:700",
      "font-size:12px",
    );

    let progress = 0;
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      if (target && (target.isContentEditable || ["INPUT", "TEXTAREA"].includes(target.tagName))) return;

      if (event.repeat) return;
      const key = event.code;
      progress = key === KONAMI[progress] ? progress + 1 : key === KONAMI[0] ? 1 : 0;
      if (progress === KONAMI.length) {
        progress = 0;
        snowBurst();
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  return null;
}
