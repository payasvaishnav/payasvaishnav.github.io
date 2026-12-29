"use client";

import { useCallback, useEffect, useRef, useState, type ComponentType } from "react";
import { BotFace, isTerminalKey, useEyes } from "./bot-face";
import "./terminal.css";

const load = () => import("./terminal");

/** The button in the corner. The terminal behind it is only downloaded when somebody wants it. */
export default function TerminalBot() {
  const [Terminal, setTerminal] = useState<ComponentType | null>(null);
  const botRef = useRef<HTMLButtonElement>(null);
  useEyes(botRef);

  const open = useCallback(() => {
    load().then((loaded) => setTerminal(() => loaded.default), () => {
      // A failed download is remembered until the page reloads. It also happens
      // in a tab left open since before the last deploy.
      if (navigator.onLine) window.location.reload();
    });
  }, []);
  const warmUp = () => { load().catch(() => {}); };

  useEffect(() => {
    if (Terminal) return;
    function onKeyDown(event: KeyboardEvent) {
      if (!isTerminalKey(event)) return;
      event.preventDefault();
      open();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [Terminal, open]);

  if (Terminal) return <Terminal />;
  return (
    <div className="term-root">
      <button
        ref={botRef}
        type="button"
        className="term-bot"
        aria-expanded={false}
        aria-label="Open terminal"
        title="Terminal (`)"
        onPointerEnter={warmUp}
        onFocus={warmUp}
        onClick={open}
      >
        <BotFace />
      </button>
    </div>
  );
}
