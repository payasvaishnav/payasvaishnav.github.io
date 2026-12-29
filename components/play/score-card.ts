"use client";

import { getGame, rankOf } from "@/lib/games";
import { artUrl, INK } from "@/lib/play-art";

const WIDTH = 1080;
const HEIGHT = 1350;
const PAPER = "#fffaf0";

/** What a card can be coloured. The last one, yellow, is only ever picked by hand. */
export const CARD_COLOURS = [
  { name: "Pink", colour: "#ff9fcf" },
  { name: "Coral", colour: "#ff9f8a" },
  { name: "Lime", colour: "#b6ec6a" },
  { name: "Mint", colour: "#7feac0" },
  { name: "Blue", colour: "#86cbff" },
  { name: "Purple", colour: "#b9a5ff" },
  { name: "Yellow", colour: "#ffc93c" },
];

let last = "";

/** A surprise for every new card, never the same twice in a row. */
export function randomColour() {
  const choices = CARD_COLOURS.slice(0, -1).filter(({ colour }) => colour !== last);
  last = choices[Math.floor(Math.random() * choices.length)].colour;
  return last;
}

const loadImage = (src: string) => new Promise<HTMLImageElement>((resolve, reject) => {
  const image = new Image();
  image.onload = () => resolve(image);
  image.onerror = reject;
  image.src = src;
});

/** Draws the picture people share. `name` may be empty. */
export async function drawScoreCard({ slug, score, name, colour, kicker }: {
  slug: string;
  score: number;
  name: string;
  colour: string;
  kicker?: string;
}): Promise<Blob | null> {
  const game = getGame(slug)!;
  const world = document.querySelector(".play-world");
  const family = (world && getComputedStyle(world).getPropertyValue("--font-toon")) || "sans-serif";
  const font = (size: number) => `800 ${size}px ${family}, sans-serif`;
  const [art] = await Promise.all([
    loadImage(artUrl(slug, 600)),
    document.fonts.load(font(60)).catch(() => []),
  ]);

  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const paint = canvas.getContext("2d");
  if (!paint) return null;

  /** One centred line, shrunk until it fits. */
  const write = (text: string, y: number, size: number, ink = INK, room = 860) => {
    let fitted = size;
    paint.font = font(fitted);
    while (fitted > 20 && paint.measureText(text).width > room) paint.font = font((fitted -= 3));
    paint.fillStyle = ink;
    paint.textAlign = "center";
    paint.textBaseline = "middle";
    paint.fillText(text, WIDTH / 2, y);
    return paint.measureText(text).width;
  };
  const box = (x: number, y: number, w: number, h: number, radius: number, fill: string) => {
    paint.beginPath();
    paint.roundRect(x, y, w, h, radius);
    paint.fillStyle = fill;
    paint.fill();
  };

  paint.fillStyle = colour;
  paint.fillRect(0, 0, WIDTH, HEIGHT);
  paint.fillStyle = "rgba(255, 255, 255, 0.38)"; // sunburst behind the character
  for (let ray = 0; ray < 14; ray += 1) {
    const angle = (ray / 14) * Math.PI * 2 + 0.1;
    paint.beginPath();
    paint.moveTo(WIDTH / 2, 480);
    paint.arc(WIDTH / 2, 480, 1300, angle, angle + Math.PI / 14);
    paint.fill();
  }

  const title = kicker ? `${game.title}${kicker.startsWith(":") ? "" : " "}${kicker}` : game.title;
  paint.font = font(64);
  const pill = Math.min(paint.measureText(title).width, 860) + 100;
  box((WIDTH - pill) / 2, 66, pill, 110, 55, INK);
  write(title, 126, 64, PAPER);

  paint.drawImage(art, WIDTH / 2 - 250, 210, 500, 500);

  box(94, 756, 916, 356, 48, INK); // shadow
  box(76, 736, 916, 356, 48, INK);
  box(84, 744, 900, 340, 42, PAPER);
  write(name ? `${name} scored` : "I scored", 806, 52, "#6b6678", 820);
  write(game.format(score), 918, 150, INK, 820);
  write(rankOf(game, score), 1026, 62, "#d42f45", 820);

  write("Think you can beat me?", 1192, 80);
  write(`${window.location.host}/fun`, 1276, 44);

  paint.strokeStyle = INK;
  paint.lineWidth = 32;
  paint.strokeRect(0, 0, WIDTH, HEIGHT);
  return new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
}
