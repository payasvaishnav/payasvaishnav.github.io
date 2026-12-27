"use client";

import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { Headphones, Maximize, Minimize, Music, X } from "lucide-react";
import ThemeToggle from "@/components/theme-toggle";
import { playSound, setSoundVolume, stopSound, type Sound } from "./ambience";
import ReadingPanel from "./reading-panel";
import { useReadingSettings } from "./settings";
import { startSpeech, stopSpeech, useSpeech, useSpeechSupported } from "./speech";
import { useReadingPosition } from "./use-reading-position";

const IDLE_MS = 2500;
const SOUNDS: [Sound | null, string][] = [
  [null, "Off"],
  ["music", "Soft music"],
  ["rain", "Rain"],
  ["noise", "Brown noise"],
];

function subscribeFullscreen(onChange: () => void) {
  document.addEventListener("fullscreenchange", onChange);
  return () => document.removeEventListener("fullscreenchange", onChange);
}

/** Mounted while focus mode is on. Everything it changes is undone on unmount. */
export default function FocusBar({ onExit }: { onExit: () => void }) {
  const { dim, textOnly } = useReadingSettings();
  const minutesLeft = useReadingPosition(dim);
  const fullscreen = useSyncExternalStore(subscribeFullscreen, () => document.fullscreenElement !== null);
  const [panel, setPanel] = useState<"sound" | "text" | null>(null);
  const [sound, setSound] = useState<Sound | null>(null);
  const [volume, setVolume] = useState(0.5);
  const [idle, setIdle] = useState(false);
  const barRef = useRef<HTMLDivElement>(null);
  const canListen = useSpeechSupported();
  const listening = useSpeech().status !== "off";

  // Before paint, so the page and the bar change together.
  useLayoutEffect(() => {
    const root = document.documentElement;
    root.dataset.focus = "";
    // Focus goes to the text, so Space and the arrow keys scroll it.
    const article = document.querySelector<HTMLElement>(".post-content");
    article?.setAttribute("tabindex", "-1");
    article?.focus({ preventScroll: true });
    return () => {
      delete root.dataset.focus;
      article?.removeAttribute("tabindex");
      stopSound();
      if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
    };
  }, []);

  useLayoutEffect(() => {
    const root = document.documentElement;
    if (textOnly) root.dataset.focusTextOnly = "";
    return () => {
      delete root.dataset.focusTextOnly;
    };
  }, [textOnly]);

  // The bar fades while reading and returns on any movement, tap or key.
  useEffect(() => {
    let timer = window.setTimeout(() => setIdle(true), IDLE_MS);
    function wake(event: Event) {
      // Scrolling under a still cursor also fires pointermove.
      if (event instanceof PointerEvent && event.type === "pointermove" && !event.movementX && !event.movementY) return;
      setIdle(false);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setIdle(true), IDLE_MS);
    }
    const events = ["pointermove", "pointerdown", "keydown"];
    events.forEach((name) => window.addEventListener(name, wake, { passive: true }));
    return () => {
      window.clearTimeout(timer);
      events.forEach((name) => window.removeEventListener(name, wake));
    };
  }, []);

  // The listening player sits outside this bar and fades with it.
  useEffect(() => {
    const root = document.documentElement;
    if (idle) root.dataset.focusIdle = "";
    return () => {
      delete root.dataset.focusIdle;
    };
  }, [idle]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      // The terminal is hidden here, so its shortcut would open it unseen.
      if (event.code === "Backquote") event.stopPropagation();
      if (event.key !== "Escape" || document.querySelector("dialog[open]")) return;
      if (!panel) return onExit();
      barRef.current?.querySelector<HTMLElement>('[aria-expanded="true"]')?.focus();
      setPanel(null);
    }
    function onPointerDown(event: PointerEvent) {
      if (!barRef.current?.contains(event.target as Node)) setPanel(null);
    }
    document.addEventListener("keydown", onKeyDown, true);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown, true);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [panel, onExit]);

  function chooseSound(next: Sound | null) {
    setSound(next);
    if (next) playSound(next, volume);
    else stopSound();
  }

  function toggleFullscreen() {
    const change = fullscreen ? document.exitFullscreen() : document.documentElement.requestFullscreen();
    change.catch(() => {}); // refused by the browser: stay as we are
  }

  const togglePanel = (name: "sound" | "text") => setPanel(panel === name ? null : name);

  return (
    <div
      ref={barRef}
      className="focus-bar"
      role="toolbar"
      aria-label="Focus mode"
      data-idle={idle && !panel ? "" : undefined}
    >
      <button type="button" className="reading-toggle focus-enter" title="Exit focus mode (Esc)" onClick={onExit}>
        <X size={14} aria-hidden="true" />
        Exit
      </button>
      {minutesLeft !== null && (
        <span className="focus-left">{minutesLeft > 0 ? `${minutesLeft} min left` : "Almost done"}</span>
      )}
      <button
        type="button"
        className="reading-toggle"
        aria-expanded={panel === "sound"}
        aria-label={sound ? "Background sound, on" : "Background sound, off"}
        title="Background sound"
        data-on={sound ? "" : undefined}
        onClick={() => togglePanel("sound")}
      >
        <Music size={14} aria-hidden="true" />
      </button>
      {canListen && (
        <button
          type="button"
          className="reading-toggle"
          aria-pressed={listening}
          aria-label="Listen to this post"
          title="Listen to this post"
          data-on={listening ? "" : undefined}
          onClick={listening ? stopSpeech : startSpeech}
        >
          <Headphones size={14} aria-hidden="true" />
        </button>
      )}
      <button
        type="button"
        className="reading-toggle"
        aria-expanded={panel === "text"}
        aria-label="Reading settings"
        title="Reading settings"
        onClick={() => togglePanel("text")}
      >
        <span aria-hidden="true" className="reading-toggle-label">Aa</span>
      </button>
      <ThemeToggle />
      {/* iPhones have no fullscreen for web pages. */}
      {document.fullscreenEnabled && (
        <button
          type="button"
          className="reading-toggle"
          aria-label={fullscreen ? "Exit full screen" : "Full screen"}
          title={fullscreen ? "Exit full screen" : "Full screen"}
          onClick={toggleFullscreen}
        >
          {fullscreen ? <Minimize size={14} aria-hidden="true" /> : <Maximize size={14} aria-hidden="true" />}
        </button>
      )}

      {panel === "text" && <ReadingPanel focusMode />}
      {panel === "sound" && (
        <div className="reading-panel">
          <fieldset className="focus-sounds">
            <legend>Background sound</legend>
            {SOUNDS.map(([value, label]) => (
              <label key={label}>
                <input
                  type="radio"
                  name="focus-sound"
                  checked={sound === value}
                  onChange={() => chooseSound(value)}
                />
                {label}
              </label>
            ))}
          </fieldset>
          <label className="reading-row focus-volume">
            Volume
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={volume}
              disabled={!sound}
              onChange={(event) => {
                setVolume(Number(event.target.value));
                setSoundVolume(Number(event.target.value));
              }}
            />
          </label>
        </div>
      )}
    </div>
  );
}
