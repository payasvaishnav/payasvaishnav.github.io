import type { CSSProperties } from "react";
import LightSwitch from "@/components/light-switch";

// A fine string of warm lights along the line under the header. Hidden unless
// <html data-festive> is set (Dec 15 to Jan 6, in the theme-init script).
const SWAGS = 4; // phones show fewer, in CSS
const BULBS = 6;
const SAG = 9; // px, how far the wire dips in the middle

export default function FairyLights() {
  return (
    <div className="fairy-lights">
      {Array.from({ length: SWAGS }, (_, swag) => (
        <div key={swag} className="fairy-swag" aria-hidden="true">
          <svg viewBox="0 0 100 10" preserveAspectRatio="none">
            {/* A quadratic curve dips half as far as its control point. */}
            <path d={`M0 0Q50 ${SAG * 2} 100 0`} />
          </svg>
          {Array.from({ length: BULBS }, (_, bulb) => {
            const t = (bulb + 0.5) / BULBS;
            const n = swag * BULBS + bulb;
            return (
              <span
                key={bulb}
                style={
                  {
                    left: `${(t * 100).toFixed(1)}%`,
                    top: `${(4 * SAG * t * (1 - t)).toFixed(1)}px`,
                    // Fixed but uneven, so the bulbs never pulse together.
                    "--d": `${(4 + ((n * 7) % 5) * 0.8).toFixed(1)}s`,
                    "--delay": `-${(((n * 13) % 9) * 0.7).toFixed(1)}s`,
                  } as CSSProperties
                }
              />
            );
          })}
        </div>
      ))}
      <LightSwitch />
    </div>
  );
}
