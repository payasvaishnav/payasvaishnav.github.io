// The share card's look, used by both the link preview (og-card.tsx) and the
// Share popup (post-share.tsx), so the two always match.

export const CARD = { width: 1200, height: 630 };
/** Everything on the card leans by this many degrees, around its center. */
export const TILT = -1.5;

const INK = "#120e10";
const CREAM = "#fff1d6";
const YELLOW = "#ffc21e";

export const BACKDROPS = [
  { name: "Blue", value: "#2563eb" },
  { name: "Red", value: "#f03a17" },
  { name: "Green", value: "#0a8f5b" },
  { name: "Violet", value: "#7c3aed" },
  { name: "Pink", value: "#e5277b" },
  { name: "Black", value: "#2a2730" },
] as const;

const channels = (hex: string) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));

export function cardColors(backdrop: string) {
  const [r, g, b] = channels(backdrop);
  // Cream letters vanish on a pale custom color, so those get dark ones.
  const pale = 0.299 * r + 0.587 * g + 0.114 * b > 165;
  return {
    ink: INK,
    paper: CREAM,
    title: pale ? INK : CREAM,
    lastLine: pale ? INK : YELLOW,
    shadow: pale ? CREAM : INK,
  };
}

// Rough width of a line set in Anton, as a share of the font size.
function textWidth(text: string) {
  let width = 0;
  for (const char of text) {
    if (/[MWmw]/.test(char)) width += 0.76;
    else if (/[ .,:;!'|Iijl]/.test(char)) width += 0.25;
    else if (/[-()[\]1ftr]/.test(char)) width += 0.33;
    else if (/[a-z]/.test(char)) width += 0.46;
    else width += 0.5;
  }
  return width;
}

function wrap(text: string, size: number, width: number) {
  const lines: string[] = [];
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const joined = lines.length ? `${lines[lines.length - 1]} ${word}` : word;
    if (lines.length && textWidth(joined) * size <= width) lines[lines.length - 1] = joined;
    else lines.push(word);
  }
  return lines;
}

/** Cuts text at a word boundary. */
function shorten(text: string, max: number) {
  if (text.length <= max) return text;
  const cut = text.slice(0, max).replace(/\s+\S*$/, "");
  return `${cut.replace(/[.,;:\s]+$/, "")}\u2026`;
}

const LEFT = 52;
const WIDTH = 1090;
const TITLE = { lineHeight: 1.08, maxSize: 210, minSize: 56 };
const DETAIL = { size: 35, lineHeight: 1.3 };
const STRIP_TOP = 486;
// Where Anton's letters sit inside a line, as a share of the font size.
const ASCENT = 1.177;
const DESCENT = 0.33;

export type CardLine = { text: string; x: number; top: number; baseline: number; size: number; lineHeight: number };

function stack(lines: string[], size: number, lineHeight: number, middle: number): CardLine[] {
  const step = size * lineHeight;
  const start = middle - (lines.length * step) / 2;
  return lines.map((text, index) => {
    const top = start + index * step;
    return { text, x: LEFT, top, baseline: top + (step - size * (ASCENT + DESCENT)) / 2 + size * ASCENT, size, lineHeight };
  });
}

/** Where every line of text goes, before the tilt. */
export function layoutCard(title: string, detail = "") {
  const [top, bottom] = [112, detail ? STRIP_TOP - 14 : 600];

  const text = shorten(title, 110).toUpperCase();
  let size = TITLE.maxSize;
  let lines = wrap(text, size, WIDTH);
  const fits = () =>
    lines.length * size * TITLE.lineHeight <= bottom - top &&
    lines.every((line) => textWidth(line) * size <= WIDTH);
  while (!fits() && size > TITLE.minSize) {
    size -= 2;
    lines = wrap(text, size, WIDTH);
  }

  let detailLines = wrap(detail, DETAIL.size, WIDTH);
  for (let max = detail.length - 1; detailLines.length > 2; max -= 4) {
    detailLines = wrap(shorten(detail, max), DETAIL.size, WIDTH);
  }

  return {
    title: stack(lines, size, TITLE.lineHeight, (top + bottom) / 2),
    detail: stack(detailLines, DETAIL.size, DETAIL.lineHeight, 552),
  };
}

/** Sunburst, halftone dots and the description's strip, as an SVG data URL. */
export function cardBackground(backdrop: string, hasDetail: boolean) {
  const { width, height } = CARD;
  const shade = `rgb(${channels(backdrop).map((value) => Math.round(value * 0.82)).join(",")})`;

  const [x, y, count] = [0, height, 56];
  const point = (turn: number) =>
    `${(x + 1500 * Math.cos(turn * 2 * Math.PI)).toFixed(1)},${(y + 1500 * Math.sin(turn * 2 * Math.PI)).toFixed(1)}`;
  const rays = Array.from({ length: count }, (_, i) =>
    `<polygon points="${x},${y} ${point(i / count)} ${point((i + 0.5) / count)}"/>`,
  ).join("");

  // Dots that grow toward the right edge, like cheap comic printing.
  let dots = "";
  for (let row = 0; row * 13 <= height; row++) {
    for (let column = 0; column * 26 <= 520; column++) {
      const cx = width - column * 26 - (row % 2) * 13;
      const cy = row * 13;
      const radius = 10 * (1 - (width - cx) / 470 - (cy / height) * 0.35);
      if (radius > 1) dots += `<circle cx="${cx}" cy="${cy}" r="${radius.toFixed(1)}"/>`;
    }
  }

  const strip = hasDetail
    ? `<g transform="rotate(${TILT} ${width / 2} ${height / 2})">` +
      `<rect x="-40" y="${STRIP_TOP - 6}" width="1280" height="240" fill="${YELLOW}"/>` +
      `<rect x="-40" y="${STRIP_TOP}" width="1280" height="240" fill="${INK}"/></g>`
    : "";

  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">` +
    `<rect width="${width}" height="${height}" fill="${backdrop}"/><g fill="${shade}">${rays}</g>` +
    `<g fill="${INK}" fill-opacity="0.28">${dots}</g>${strip}</svg>`;
  return `data:image/svg+xml;base64,${btoa(svg)}`;
}

/** How far the title's solid shadow reaches. */
export const SHADOW = 9;
