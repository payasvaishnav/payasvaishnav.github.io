"use client";

import { useRef, useState } from "react";

type Hsv = { h: number; s: number; v: number };

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

function hsvToHex({ h, s, v }: Hsv) {
  const sat = s / 100;
  const val = v / 100;
  const c = val * sat;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = val - c;
  const [r, g, b] =
    h < 60 ? [c, x, 0]
    : h < 120 ? [x, c, 0]
    : h < 180 ? [0, c, x]
    : h < 240 ? [0, x, c]
    : h < 300 ? [x, 0, c]
    : [c, 0, x];
  return (
    "#" +
    [r, g, b]
      .map((n) => Math.round((n + m) * 255).toString(16).padStart(2, "0"))
      .join("")
  );
}

/** Accepts "abc", "#abc", "aabbcc" and "#aabbcc"; null if it isn't a colour. */
function parseHex(input: string): string | null {
  const text = input.trim().replace(/^#/, "");
  if (/^[0-9a-f]{3}$/i.test(text)) {
    return "#" + text.split("").map((ch) => ch + ch).join("").toLowerCase();
  }
  return /^[0-9a-f]{6}$/i.test(text) ? `#${text.toLowerCase()}` : null;
}

function hexToHsv(hex: string): Hsv {
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  const max = Math.max(r, g, b);
  const d = max - Math.min(r, g, b);
  let h = 0;
  if (d !== 0) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h = (h * 60 + 360) % 360;
  }
  return { h, s: max === 0 ? 0 : (d / max) * 100, v: max * 100 };
}

type ColorPickerProps = {
  /** Starting colour as #rrggbb. The picker keeps its own state while open. */
  value: string;
  onChange: (hex: string) => void;
};

export default function ColorPicker({ value, onChange }: ColorPickerProps) {
  const areaRef = useRef<HTMLDivElement>(null);
  const [hsv, setHsv] = useState<Hsv>(() => hexToHsv(value));
  const [text, setText] = useState(value);
  const [invalid, setInvalid] = useState(false);

  function commit(next: Hsv) {
    const hex = hsvToHex(next);
    setHsv(next);
    setText(hex);
    setInvalid(false);
    onChange(hex);
  }

  function pickFromPointer(event: React.PointerEvent<HTMLDivElement>) {
    const rect = areaRef.current?.getBoundingClientRect();
    if (!rect) return;
    commit({
      h: hsv.h,
      s: clamp(((event.clientX - rect.left) / rect.width) * 100, 0, 100),
      v: clamp(100 - ((event.clientY - rect.top) / rect.height) * 100, 0, 100),
    });
  }

  function onAreaKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    const step = event.shiftKey ? 10 : 2;
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, step],
      ArrowDown: [0, -step],
    };
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    commit({ h: hsv.h, s: clamp(hsv.s + move[0], 0, 100), v: clamp(hsv.v + move[1], 0, 100) });
  }

  return (
    <div className="color-picker">
      <div
        ref={areaRef}
        className="color-area"
        style={{ backgroundColor: `hsl(${hsv.h} 100% 50%)` }}
        role="slider"
        tabIndex={0}
        aria-label="Color shade"
        aria-valuetext={`${Math.round(hsv.s)}% saturation, ${Math.round(hsv.v)}% brightness`}
        aria-valuenow={Math.round(hsv.v)}
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          pickFromPointer(event);
        }}
        onPointerMove={(event) => {
          if (event.buttons) pickFromPointer(event);
        }}
        onKeyDown={onAreaKeyDown}
      >
        <span
          className="color-handle"
          style={{ left: `${hsv.s}%`, top: `${100 - hsv.v}%`, background: hsvToHex(hsv) }}
        />
      </div>

      <input
        type="range"
        className="color-hue"
        min={0}
        max={360}
        step={1}
        value={Math.round(hsv.h)}
        aria-label="Hue"
        onChange={(event) => commit({ ...hsv, h: Number(event.target.value) })}
      />

      <label className="color-hex">
        <span>Hex</span>
        <input
          type="text"
          value={text}
          spellCheck={false}
          autoComplete="off"
          maxLength={7}
          aria-invalid={invalid}
          onChange={(event) => {
            const raw = event.target.value;
            setText(raw);
            const hex = parseHex(raw);
            setInvalid(!hex && raw.trim() !== "");
            if (hex) {
              setHsv(hexToHsv(hex));
              onChange(hex);
            }
          }}
          onBlur={() => {
            // Snap a half-typed value back to the colour actually in use.
            setText(hsvToHex(hsv));
            setInvalid(false);
          }}
        />
      </label>
    </div>
  );
}
