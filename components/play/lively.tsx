"use client";

import { useEffect } from "react";
import { isOnControl } from "./shared";
import { sfx, useMusic, wakeMusic } from "./sound";

/** Starts the music, gives buttons a pop, and lets the characters watch the pointer. */
export default function Lively() {
  useMusic();

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      if (!target.closest(".play-button, .play-tile")) return;
      wakeMusic();
      sfx("click");
    };

    let frame = 0;
    const onMove = (event: PointerEvent) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        document.querySelectorAll<HTMLElement>(".play-art").forEach((art) => {
          const box = art.getBoundingClientRect();
          const x = event.clientX - box.left - box.width / 2;
          const y = event.clientY - box.top - box.height / 2;
          const far = Math.max(Math.hypot(x, y), 40);
          art.style.setProperty("--look-x", `${((x / far) * 2.6).toFixed(2)}px`);
          art.style.setProperty("--look-y", `${((y / far) * 2.6).toFixed(2)}px`);
        });
      });
    };

    // Game keys must not scroll the page, nor may the last few presses after a game ends.
    let played = -Infinity;
    const onKeyDown = (event: KeyboardEvent) => {
      if (!["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(event.code) || isOnControl(event)) return;
      if (document.querySelector(".play-canvas, .play-snake")) played = event.timeStamp;
      if (event.timeStamp - played < 1200) event.preventDefault();
    };

    document.addEventListener("click", onClick);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("pointermove", onMove);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("click", onClick);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("pointermove", onMove);
    };
  }, []);

  return null;
}
