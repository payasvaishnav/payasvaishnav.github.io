"use client";

import { useEffect } from "react";

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

/**
 * Adds a "Copy" button to every code block inside the article. The article is
 * server-rendered HTML, so the buttons are attached after mount.
 */
export default function CodeCopyButtons() {
  useEffect(() => {
    const blocks = document.querySelectorAll<HTMLPreElement>(".post-content pre");
    const timers = new Set<number>();

    blocks.forEach((pre) => {
      // Skip the plain-text fallback shown while a diagram is still rendering,
      // and anything already wrapped (dev mode runs effects twice).
      if (pre.closest(".system-diagram") || pre.parentElement?.classList.contains("code-block")) {
        return;
      }

      const wrapper = document.createElement("div");
      wrapper.className = "code-block";
      pre.parentNode?.insertBefore(wrapper, pre);
      wrapper.appendChild(pre);

      const button = document.createElement("button");
      button.type = "button";
      button.className = "code-copy";
      button.textContent = "Copy";
      button.setAttribute("aria-label", "Copy code to clipboard");
      button.addEventListener("click", async () => {
        const ok = await copyText((pre.querySelector("code") ?? pre).textContent ?? "");
        button.textContent = ok ? "Copied" : "Failed";
        const timer = window.setTimeout(() => {
          button.textContent = "Copy";
          timers.delete(timer);
        }, 1400);
        timers.add(timer);
      });
      wrapper.appendChild(button);
    });

    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, []);

  return null;
}
