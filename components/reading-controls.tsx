"use client";

import { useEffect, useRef, useState } from "react";
import { Minus, Plus } from "lucide-react";

const SIZE_KEY = "read-size";
const FONT_KEY = "read-font";
const DEFAULT_SIZE = 1;
const MAX_SIZE = 4;

type Font = "default" | "readable";

function apply(size: number, font: Font) {
  const root = document.documentElement;
  root.dataset.readSize = String(size);
  root.dataset.readFont = font;
}

export default function ReadingControls() {
  const [open, setOpen] = useState(false);
  const [size, setSize] = useState(DEFAULT_SIZE);
  const [font, setFont] = useState<Font>("default");
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const storedSize = Number(window.localStorage.getItem(SIZE_KEY));
    const storedFont = window.localStorage.getItem(FONT_KEY);
    if (Number.isInteger(storedSize) && storedSize >= 0 && storedSize <= MAX_SIZE) {
      setSize(storedSize);
    }
    if (storedFont === "readable") setFont("readable");
  }, []);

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

  function update(nextSize: number, nextFont: Font) {
    setSize(nextSize);
    setFont(nextFont);
    apply(nextSize, nextFont);
    window.localStorage.setItem(SIZE_KEY, String(nextSize));
    window.localStorage.setItem(FONT_KEY, nextFont);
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

      {open && (
        <div className="reading-panel" role="group" aria-label="Reading settings">
          <div className="reading-row">
            <span>Text size</span>
            <div className="reading-stepper">
              <button
                type="button"
                aria-label="Smaller text"
                disabled={size <= 0}
                onClick={() => update(size - 1, font)}
              >
                <Minus size={14} aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="Larger text"
                disabled={size >= MAX_SIZE}
                onClick={() => update(size + 1, font)}
              >
                <Plus size={14} aria-hidden="true" />
              </button>
            </div>
          </div>
          <div className="reading-row">
            <span>Easy-read font</span>
            <button
              type="button"
              className="reading-switch"
              role="switch"
              aria-checked={font === "readable"}
              aria-label="Easy-read font"
              onClick={() => update(size, font === "readable" ? "default" : "readable")}
            />
          </div>
          {(size !== DEFAULT_SIZE || font !== "default") && (
            <button type="button" className="reading-reset" onClick={() => update(DEFAULT_SIZE, "default")}>
              Reset
            </button>
          )}
        </div>
      )}
    </div>
  );
}
