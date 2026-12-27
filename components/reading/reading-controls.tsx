"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal, flushSync } from "react-dom";
import { BookOpen, Headphones } from "lucide-react";
import FocusBar from "./focus-bar";
import ListenBar from "./listen-bar";
import ReadingPanel from "./reading-panel";
import ResumePrompt from "./resume-prompt";
import { startSpeech, stopSpeech, useSpeech, useSpeechSupported } from "./speech";
import { articleBlocks } from "./use-reading-position";

/** Runs a layout change while keeping the paragraph being read where it was. */
function keepPlace(change: () => void) {
  const scrolled = window.scrollY > 0;
  const anchor = articleBlocks().find((block) => block.getBoundingClientRect().bottom > 80);
  const before = anchor?.getBoundingClientRect().top ?? 0;
  change();
  if (!anchor || !scrolled) return;
  window.scrollBy({ top: anchor.getBoundingClientRect().top - before, behavior: "instant" });
}

export default function ReadingControls() {
  const [open, setOpen] = useState(false);
  const [focused, setFocused] = useState(false);
  const canListen = useSpeechSupported();
  const listening = useSpeech().status !== "off";
  const rootRef = useRef<HTMLDivElement>(null);
  const focusButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  function enter() {
    setOpen(false);
    keepPlace(() => flushSync(() => setFocused(true)));
  }

  function exit() {
    keepPlace(() => flushSync(() => setFocused(false)));
    focusButtonRef.current?.focus({ preventScroll: true });
  }

  return (
    <div className="reading-controls" ref={rootRef}>
      <button
        type="button"
        className="reading-toggle"
        aria-expanded={open}
        aria-label="Reading settings"
        title="Reading settings"
        onClick={() => setOpen((value) => !value)}
      >
        <span aria-hidden="true" className="reading-toggle-label">Aa</span>
      </button>
      <button type="button" className="reading-toggle focus-enter" ref={focusButtonRef} onClick={enter}>
        <BookOpen size={14} aria-hidden="true" />
        Focus mode
      </button>
      {canListen && (
        <button
          type="button"
          className="reading-toggle focus-enter"
          aria-pressed={listening}
          onClick={listening ? stopSpeech : startSpeech}
        >
          <Headphones size={14} aria-hidden="true" />
          Listen
        </button>
      )}

      {open && <ReadingPanel />}
      {/* False while rendering on the server, where there is no body to use. */}
      {canListen && createPortal(<ListenBar />, document.body)}
      {focused && createPortal(<FocusBar onExit={exit} />, document.body)}
      <ResumePrompt />
    </div>
  );
}
