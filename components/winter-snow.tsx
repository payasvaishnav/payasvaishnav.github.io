import type { CSSProperties } from "react";

// A handful of flakes, fixed values so server and client markup always match.
// Hidden unless <html data-season="winter"> (set in the theme-init script).
const FLAKES = [
  { left: 8, size: 10, duration: 19, delay: 0 },
  { left: 21, size: 8, duration: 24, delay: 7 },
  { left: 34, size: 13, duration: 21, delay: 12 },
  { left: 47, size: 8, duration: 26, delay: 3 },
  { left: 60, size: 10, duration: 20, delay: 15 },
  { left: 72, size: 8, duration: 25, delay: 9 },
  { left: 85, size: 13, duration: 22, delay: 5 },
  { left: 94, size: 8, duration: 27, delay: 17 },
];

export default function WinterSnow() {
  return (
    <div className="winter-snow" aria-hidden="true">
      {FLAKES.map((f, i) => (
        <svg
          key={i}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          style={
            {
              "--x": `${f.left}%`,
              "--s": `${f.size}px`,
              "--d": `${f.duration}s`,
              "--delay": `-${f.delay}s`,
            } as CSSProperties
          }
        >
          <path d="M12 2v20M3.34 7l17.32 10M3.34 17L20.66 7M12 5l-2-2M12 5l2-2M12 19l-2 2M12 19l2 2M5.6 8.5L3 8.2M5.6 8.5l-.9-2.5M18.4 15.5l2.6.3M18.4 15.5l.9 2.5M5.6 15.5L3 15.8M5.6 15.5l-.9 2.5M18.4 8.5L21 8.2M18.4 8.5l-.9-2.5" />
        </svg>
      ))}
    </div>
  );
}
