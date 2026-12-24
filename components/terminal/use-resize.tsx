import { useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";

const KEY = "term-size";
const MIN_W = 300;
const MIN_H = 260;
const STEP = 24;

type Size = { w: number; h: number };
type Edge = "top" | "left" | "corner";

function stored(): Size | null {
  if (typeof window === "undefined") return null;
  try {
    const size = JSON.parse(window.localStorage.getItem(KEY) ?? "null");
    return Number.isFinite(size?.w) && Number.isFinite(size?.h) ? size : null;
  } catch {
    return null;
  }
}

function save(size: Size | null) {
  try {
    if (size) window.localStorage.setItem(KEY, JSON.stringify(size));
    else window.localStorage.removeItem(KEY);
  } catch {
    // storage unavailable: the size just isn't remembered
  }
}

/** The window is pinned bottom-right, so it resizes from its top and left edges. */
export function useResize() {
  const [size, setSize] = useState<Size | null>(stored);

  function resize(edge: Edge, box: DOMRect, dx: number, dy: number) {
    const clamp = (value: number, min: number, max: number) => Math.round(Math.min(Math.max(value, min), max));
    const next = {
      w: edge === "top" ? (size?.w ?? box.width) : clamp(box.width - dx, MIN_W, box.right - 16),
      h: edge === "left" ? (size?.h ?? box.height) : clamp(box.height - dy, MIN_H, box.bottom - 72),
    };
    setSize(next);
    save(next);
  }

  function onPointerDown(edge: Edge, event: PointerEvent<HTMLElement>) {
    event.preventDefault();
    const handle = event.currentTarget;
    const box = handle.parentElement!.getBoundingClientRect();
    const { clientX, clientY, pointerId } = event;
    handle.setPointerCapture(pointerId);

    const move = (e: globalThis.PointerEvent) => resize(edge, box, e.clientX - clientX, e.clientY - clientY);
    const stop = () => {
      handle.removeEventListener("pointermove", move);
      handle.removeEventListener("lostpointercapture", stop);
    };
    handle.addEventListener("pointermove", move);
    handle.addEventListener("lostpointercapture", stop);
  }

  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [-STEP, 0],
      ArrowRight: [STEP, 0],
      ArrowUp: [0, -STEP],
      ArrowDown: [0, STEP],
    };
    if (!(event.key in moves)) return;
    event.preventDefault();
    const box = event.currentTarget.parentElement!.getBoundingClientRect();
    resize("corner", box, ...moves[event.key]);
  }

  const handles = (
    <>
      <div className="term-grip is-top" onPointerDown={(e) => onPointerDown("top", e)} />
      <div className="term-grip is-left" onPointerDown={(e) => onPointerDown("left", e)} />
      <button
        type="button"
        className="term-grip is-corner"
        aria-label="Resize terminal (arrow keys)"
        onPointerDown={(e) => onPointerDown("corner", e)}
        onKeyDown={onKeyDown}
      />
    </>
  );

  const style = size ? ({ "--term-w": `${size.w}px`, "--term-h": `${size.h}px` } as CSSProperties) : undefined;

  function reset() {
    setSize(null);
    save(null);
  }

  return { style, handles, reset };
}
