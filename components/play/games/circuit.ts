// The track, as a row of short flat pieces. Everyone races the same one, so times can be compared.

export const PIECE = 200; // length of one piece, in track units
export const START = 12; // the piece you start on
export const FINISH = 2560;

export type Piece = { curve: number; y: number };

// Length in pieces, how hard it bends (minus is left), and how much it climbs.
const SECTIONS: [length: number, curve: number, climb: number][] = [
  [260, 0, 0], [150, 3, 0], [90, -3.5, 10], [160, 0, 20], [140, 4.6, 0], [110, -2, -15],
  [200, 0, -15], [130, -4.4, 0], [130, 3, 15], [100, -3, 10], [220, 0, 0], [180, 2.5, -25],
  [90, -4.6, 0], [90, 4.6, 0], [160, 0, 10], [150, -3, -10], [540, 0, 0],
];

export const PIECES: Piece[] = [];
let height = 0;
for (const [length, curve, climb] of SECTIONS) {
  for (let i = 0; i < length; i += 1) {
    const along = i / length;
    const bend = Math.min(along * 4, (1 - along) * 4, 1); // eases into and out of the corner
    PIECES.push({ curve: curve * bend, y: height + climb * 120 * (0.5 - Math.cos(along * Math.PI) / 2) });
  }
  height += climb * 120;
}

/** Green strips that open the rear wing: where they start, and where across the road (-1 to 1). */
export const BOOSTS: [piece: number, x: number][] = [
  [185, -0.5], [560, 0.5], [960, 0], [1065, -0.5], [1540, 0.5], [1640, -0.4], [2110, 0.3], [2420, -0.3],
];
export const BOOST_LENGTH = 12;
export const BOOST_WIDTH = 0.24;

const boards = new Map<number, string>([
  [60, "PUSH!"], [285, "TURN 1"], [520, "BOX, BOX"], [680, "HOLD ON"], [1000, "FLAT OUT"], [1390, "NICE LINE"], [1500, "SEND IT"], [1900, "EASY NOW"], [2080, "LAST BIT"], [2380, "GO GO GO"],
]);

/** What stands beside a piece of road, if anything. */
export function besides(piece: number): { kind: "tree" | "stand" | "board"; side: number; text?: string } | null {
  const text = boards.get(piece);
  if (text) return { kind: "board", side: piece % 40 ? 1 : -1, text };
  const party = piece < 130 || (piece > FINISH - 110 && piece < FINISH + 90);
  if (party) return piece % 14 === 0 ? { kind: "stand", side: piece % 28 ? 1 : -1 } : null;
  return piece % 9 === 0 ? { kind: "tree", side: piece % 2 ? 1 : -1 } : null;
}
