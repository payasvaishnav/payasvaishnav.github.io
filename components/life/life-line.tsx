"use client";

import { Fragment, useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { X } from "lucide-react";
import { STRINGS, Tabla, Ukulele } from "./instruments";
import { BOLS, pluck } from "./sounds";
import "./life-line.css";

type Instrument = "tabla" | "ukulele";

const CARD_WIDTH = 290;
const TABLA_KEYS: Record<string, keyof typeof BOLS> = { d: "dha", h: "dhin", n: "na", t: "tin", g: "ge" };

export default function LifeLine({ text, playable }: { text: string; playable: boolean }) {
  const [open, setOpen] = useState<{ what: Instrument; style: CSSProperties } | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  const play = useCallback((name: string) => {
    const string = STRINGS.find((item) => item.name === name);
    if (string) pluck(string.frequency);
    else BOLS[name as keyof typeof BOLS]();

    const card = rootRef.current;
    const shape = card?.querySelector(`[data-sound="${name}"]`) ?? card?.querySelector(".life-art");
    if (!shape || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    shape.animate(
      [{ transform: "translateY(0)" }, { transform: "translateY(2px)" }, { transform: "translateY(-1px)" }, { transform: "translateY(0)" }],
      { duration: 220 },
    );
  }, []);

  function toggle(what: Instrument, word: HTMLElement) {
    if (open?.what === what) return setOpen(null);
    // Sit just above the tapped word, without spilling past the paragraph.
    const width = rootRef.current!.clientWidth;
    const card = Math.min(CARD_WIDTH, width);
    const left = Math.min(Math.max(word.offsetLeft + word.offsetWidth / 2 - card / 2, 0), width - card);
    setOpen({ what, style: { left, width: card, bottom: `calc(100% - ${word.offsetTop}px + 8px)` } });
  }

  useEffect(() => {
    if (!open) return;
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      // Leave typing alone, including in the search box and the terminal.
      if (target?.closest("input, textarea, .term-window, dialog")) return;
      if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
      if (event.key === "Escape") return setOpen(null);
      const name = open?.what === "tabla" ? TABLA_KEYS[event.key.toLowerCase()] : STRINGS[Number(event.key) - 1]?.name;
      if (name) play(name);
    }
    function onPointerDown(event: PointerEvent) {
      const target = event.target as Element;
      if (!target.closest(".life-card, .life-word, .term-root")) setOpen(null);
    }
    // The card's position is measured once, so close it if the layout changes.
    const close = () => setOpen(null);
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("resize", close);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("resize", close);
    };
  }, [open, play]);

  const word = (what: Instrument) => (
    <button
      type="button"
      className="life-word"
      aria-expanded={open?.what === what}
      onClick={(event) => toggle(what, event.currentTarget)}
    >
      {what}
    </button>
  );

  return (
    <div className="life" ref={rootRef}>
      <p>
        <strong>life.</strong>{" "}
        {/* The instruments' names in the text become the buttons that open them. */}
        {text.split(/\b(tabla|ukulele)\b/).map((part, index) =>
          playable && index % 2 ? <Fragment key={index}>{word(part as Instrument)}</Fragment> : part,
        )}
      </p>

      {open && (
        <div key={open.what} className="life-card" style={open.style} role="group" aria-label={open.what}>
          <button type="button" className="life-close" aria-label="Close" onClick={() => setOpen(null)}>
            <X size={14} aria-hidden="true" />
          </button>
          {open.what === "tabla" ? <Tabla play={play} /> : <Ukulele play={play} />}
          <span className="life-help">
            {open.what === "tabla" ? "tap the drums" : "strum the strings"}
            <span className="life-keys">
              or press
              {(open.what === "tabla" ? Object.keys(TABLA_KEYS) : ["1", "2", "3", "4"]).map((key) => (
                <kbd key={key}>{key.toUpperCase()}</kbd>
              ))}
            </span>
          </span>
        </div>
      )}
    </div>
  );
}
