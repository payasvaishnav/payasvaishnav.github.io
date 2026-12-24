import type { KeyboardEvent, PointerEvent } from "react";

/** Play a sound by name and nudge whatever is drawn for it. */
export type Play = (name: string) => void;

// Props that turn an SVG shape into a playable, focusable control.
function playable(name: string, label: string, play: Play) {
  return {
    "data-sound": name,
    role: "button",
    tabIndex: 0,
    "aria-label": label,
    onPointerDown: (event: PointerEvent) => {
      event.preventDefault();
      play(name);
    },
    onKeyDown: (event: KeyboardEvent) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      play(name);
    },
  };
}

export function Tabla({ play }: { play: Play }) {
  return (
    <svg className="life-art" viewBox="0 0 260 170">
      <g className="art-body">
        {/* cushion rings the drums sit on */}
        <ellipse cx="78" cy="146" rx="50" ry="13" />
        <ellipse cx="190" cy="148" rx="40" ry="12" />
        {/* bayan: the round bass drum */}
        <path d="M20 66C12 100 30 146 78 148S144 100 136 66Z" />
        {/* dayan: the taller treble drum */}
        <path d="M153 48L146 130Q150 150 190 150T234 130L227 48Z" />
      </g>
      {/* leather straps and tuning blocks */}
      <g className="art-strap">
        <path d="M22 72L36 128L48 82L62 142L78 86L94 142L108 82L120 128L134 72" />
        <path d="M155 56L158 140L170 62L178 148L190 64L202 148L210 62L222 140L225 56" />
      </g>
      <g className="art-block">
        <rect x="160" y="98" width="9" height="20" rx="3" />
        <rect x="185" y="102" width="9" height="20" rx="3" />
        <rect x="211" y="98" width="9" height="20" rx="3" />
      </g>

      <g className="art-zone" {...playable("ge", "Bass drum: ge", play)}>
        <ellipse className="art-rim" cx="78" cy="64" rx="60" ry="26" />
        <ellipse className="art-head" cx="78" cy="63" rx="50" ry="20" />
        <ellipse className="art-ink" cx="90" cy="60" rx="21" ry="9" />
      </g>
      <g className="art-zone" {...playable("na", "Treble drum rim: na", play)}>
        <ellipse className="art-rim" cx="190" cy="47" rx="39" ry="18" />
        <ellipse className="art-head" cx="190" cy="46" rx="32" ry="14" />
      </g>
      <g className="art-zone" {...playable("tin", "Treble drum centre: tin", play)}>
        <ellipse className="art-ink" cx="190" cy="46" rx="16" ry="7" />
      </g>
    </svg>
  );
}

export const STRINGS = [
  { name: "G", frequency: 392 },
  { name: "C", frequency: 261.63 },
  { name: "E", frequency: 329.63 },
  { name: "A", frequency: 440 },
];

export function Ukulele({ play }: { play: Play }) {
  return (
    <svg className="life-art" viewBox="0 0 260 130">
      {/* body, neck and head */}
      <path
        className="art-wood"
        d="M12 65C12 28 36 12 62 12C84 12 92 30 108 34C122 37 134 34 134 50V80C134 96 122 93 108 96C92 100 84 118 62 118C36 118 12 102 12 65Z"
      />
      <rect className="art-neck" x="130" y="50" width="82" height="30" />
      <path className="art-wood" d="M212 48L240 42Q250 65 240 88L212 82Z" />
      <g className="art-peg">
        <circle cx="224" cy="39" r="4" />
        <circle cx="238" cy="36" r="4" />
        <circle cx="224" cy="91" r="4" />
        <circle cx="238" cy="94" r="4" />
      </g>
      <g className="art-fret">
        <path d="M145 50v30M160 50v30M174 50v30M187 50v30M200 50v30" />
      </g>
      <circle className="art-hole" cx="92" cy="65" r="21" />
      <rect className="art-neck" x="38" y="49" width="8" height="32" rx="2" />

      {STRINGS.map(({ name }, i) => {
        const y = 54.5 + i * 7;
        return (
          <g
            key={name}
            className="art-string"
            {...playable(name, `${name} string`, play)}
            // Sweeping across the strings strums them.
            onPointerEnter={(event) => {
              if (event.pointerType === "mouse" || event.buttons) play(name);
            }}
            onPointerDown={(event) => {
              event.preventDefault();
              // Let a finger drag onto the next string.
              (event.target as Element).releasePointerCapture(event.pointerId);
              play(name);
            }}
          >
            <line className="art-reach" x1="42" x2="212" y1={y} y2={y} />
            <line className="art-wire" x1="42" x2="212" y1={y} y2={y} />
          </g>
        );
      })}
    </svg>
  );
}
