"use client";

import type { Random } from "./random";

export type Board = { size: number; odd: number; base: string; other: string };

export function makeBoard(found: number, random: Random = Math.random): Board {
  const size = Math.min(2 + Math.floor((found + 1) / 2), 7);
  const hue = Math.floor(random() * 360);
  const light = 48 + random() * 12;
  // The gap starts obvious and shrinks to barely there.
  const gap = Math.max(18 * 0.9 ** found, 2.6) * (random() < 0.5 ? 1 : -1);
  return {
    size,
    odd: Math.floor(random() * size * size),
    base: `hsl(${hue} 55% ${light}%)`,
    other: `hsl(${hue} 55% ${light + gap}%)`,
  };
}

export function OddGrid({ board, onTap }: { board: Board; onTap: (cell: number) => void }) {
  return (
    <div className="play-odd" style={{ gridTemplateColumns: `repeat(${board.size}, 1fr)` }}>
      {Array.from({ length: board.size ** 2 }, (_, cell) => (
        <button
          key={cell}
          type="button"
          aria-label={`Square ${cell + 1}`}
          style={{ background: cell === board.odd ? board.other : board.base }}
          onClick={() => onTap(cell)}
        />
      ))}
    </div>
  );
}
