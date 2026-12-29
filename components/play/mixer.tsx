"use client";

import type { Random } from "./random";

export type Colour = [hue: number, saturation: number, lightness: number];

export const NEUTRAL: Colour = [180, 50, 50];
export const css = ([h, s, l]: Colour) => `hsl(${h} ${s}% ${l}%)`;

/** Nothing too grey, dark or pale to remember. */
export function mixColour(random: Random = Math.random): Colour {
  const between = (low: number, high: number) => Math.round(low + random() * (high - low));
  return [between(0, 359), between(30, 95), between(28, 74)];
}

/** HSL to OKLab, where equal distances look about equally different. */
function lab([h, s, l]: Colour) {
  const a = (s / 100) * Math.min(l / 100, 1 - l / 100);
  const [r, g, b] = [0, 8, 4].map((n) => {
    const k = (n + h / 30) % 12;
    const value = l / 100 - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  const x = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const y = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const z = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * x + 0.793617785 * y - 0.0040720468 * z,
    1.9779984951 * x - 2.428592205 * y + 0.4505937099 * z,
    0.0259040371 * x + 0.7827717662 * y - 0.8086757660 * z,
  ];
}

/** Out of 10. */
export function points(target: Colour, answer: Colour) {
  const other = lab(answer);
  const distance = Math.hypot(...lab(target).map((value, index) => value - other[index]));
  return Math.round(Math.max(0, 1 - distance / 0.25) * 100) / 10;
}

const SLIDERS = [
  { name: "Colour", max: 359, track: () => "linear-gradient(90deg, red, yellow, lime, cyan, blue, magenta, red)" },
  { name: "Strength", max: 100, track: ([h, , l]: Colour) => `linear-gradient(90deg, ${css([h, 0, l])}, ${css([h, 100, l])})` },
  { name: "Brightness", max: 100, track: ([h, s]: Colour) => `linear-gradient(90deg, #000, ${css([h, s, 50])}, #fff)` },
];

export function Sliders({ value: answer, onChange }: { value: Colour; onChange: (colour: Colour) => void }) {
  return (
    <div className="play-sliders">
      {SLIDERS.map(({ name, max, track }, index) => (
        <label key={name}>
          {name}
          <input
            type="range"
            min={0}
            max={max}
            value={answer[index]}
            style={{ background: track(answer) }}
            onChange={(event) => {
              const value = [...answer] as Colour;
              value[index] = Number(event.target.value);
              onChange(value);
            }}
          />
        </label>
      ))}
    </div>
  );
}
