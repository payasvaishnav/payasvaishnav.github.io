"use client";

import { useEffect, useRef, useState } from "react";
import { finish, isOnControl, Result, Start, type Outcome } from "../shared";
import { sfx, string } from "../sound";
import { fit, loop, toonFont, TOON } from "./canvas";

const BLOCK = 30;
const NOTES = [262, 294, 330, 392, 440]; // a pentatonic scale, so every note fits

type Block = { x: number; width: number };
type Scrap = Block & { y: number; speed: number; hue: number };

const hueOf = (level: number) => (205 + level * 9) % 360;

export default function Stack() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [run, setRun] = useState(0);
  const [outcome, setOutcome] = useState<Outcome | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || run === 0) return;
    const { paint, width, height } = fit(canvas);
    const first = Math.min(width * 0.5, 200);
    const tower: Block[] = [{ x: (width - first) / 2, width: first }];
    let scraps: Scrap[] = [];
    let moving = { x: 0, width: first, direction: 1 };
    let camera = 0;
    let streak = 0;
    let flash = 0;
    let over = false;
    let timer = 0;

    // Level 0 is the base. The view climbs with the tower.
    const topOf = (level: number) => height - 40 - (level + 1) * BLOCK + camera;

    const drop = () => {
      if (over) return;
      const level = tower.length;
      const below = tower[level - 1];
      const offset = moving.x - below.x;
      if (Math.abs(offset) < 5) {
        streak += 1;
        flash = 1;
        // Three perfect drops in a row win a little width back.
        const grown = streak >= 3 ? Math.min(below.width + 8, first) : below.width;
        tower.push({ x: below.x - (grown - below.width) / 2, width: grown });
        string(NOTES[streak % 5] * 2 ** Math.min(Math.floor(streak / 5), 2));
      } else {
        streak = 0;
        const left = Math.max(moving.x, below.x);
        const right = Math.min(moving.x + moving.width, below.x + below.width);
        const scrap = { y: topOf(level), speed: 0, hue: hueOf(level) };
        if (right - left <= 0) {
          over = true;
          sfx("bad");
          scraps.push({ ...scrap, x: moving.x, width: moving.width });
          const result = finish("stack", level - 1);
          timer = window.setTimeout(() => setOutcome(result), 900);
          return;
        }
        tower.push({ x: left, width: right - left });
        scraps.push(offset > 0
          ? { ...scrap, x: right, width: moving.x + moving.width - right }
          : { ...scrap, x: moving.x, width: left - moving.x });
        sfx("move");
      }
      const top = tower[tower.length - 1];
      const fromLeft = tower.length % 2 === 1;
      moving = { x: fromLeft ? 0 : width - top.width, width: top.width, direction: fromLeft ? 1 : -1 };
    };

    const step = (seconds: number) => {
      const speed = Math.min(170 + tower.length * 7, 430) * Math.min(width / 420, 1.2);
      if (!over) {
        moving.x += moving.direction * speed * seconds;
        if (moving.x < 0) moving = { ...moving, x: 0, direction: 1 };
        if (moving.x > width - moving.width) moving = { ...moving, x: width - moving.width, direction: -1 };
      }
      const climb = Math.max((tower.length + 1) * BLOCK - height * 0.55, 0);
      const rise = (climb - camera) * Math.min(seconds * 6, 1);
      camera += rise;
      flash = Math.max(flash - seconds * 2.5, 0);
      scraps.forEach((scrap) => {
        scrap.speed += 1300 * seconds;
        scrap.y += scrap.speed * seconds + rise;
      });
      scraps = scraps.filter((scrap) => scrap.y < height + BLOCK);

      const box = (x: number, y: number, wide: number, hue: number) => {
        paint.beginPath();
        paint.roundRect(x, y, wide, BLOCK, Math.min(6, wide / 2));
        paint.fillStyle = `hsl(${hue} 85% 66%)`;
        paint.fill();
        paint.strokeStyle = TOON.ink;
        paint.lineWidth = 3.5;
        paint.stroke();
      };
      /** The moving block watches where it is about to land. */
      const face = (x: number, y: number) => {
        for (const side of [-8, 8]) {
          paint.beginPath();
          paint.arc(x + side, y, 6, 0, Math.PI * 2);
          paint.fillStyle = "#fff";
          paint.fill();
          paint.lineWidth = 2.5;
          paint.stroke();
          paint.beginPath();
          paint.arc(x + side, y + 2, 2.6, 0, Math.PI * 2);
          paint.fillStyle = TOON.ink;
          paint.fill();
        }
      };
      paint.clearRect(0, 0, width, height);
      tower.forEach((block, level) => {
        const y = topOf(level);
        if (y < height) box(block.x, y, block.width, hueOf(level));
      });
      if (flash > 0) {
        const top = tower[tower.length - 1];
        paint.globalAlpha = flash;
        paint.strokeStyle = TOON.ink;
        paint.lineWidth = 2;
        const spread = (1 - flash) * 10 + 2;
        paint.strokeRect(top.x - spread, topOf(tower.length - 1) - spread, top.width + spread * 2, BLOCK + spread * 2);
        paint.globalAlpha = 1;
      }
      scraps.forEach((scrap) => box(scrap.x, scrap.y, scrap.width, scrap.hue));
      if (!over) {
        const y = topOf(tower.length);
        box(moving.x, y, moving.width, hueOf(tower.length));
        if (moving.width > 34) face(moving.x + moving.width / 2, y + BLOCK / 2);
      }

      paint.fillStyle = TOON.ink;
      paint.textAlign = "center";
      paint.font = `800 54px ${toonFont()}`;
      paint.fillText(String(tower.length - 1), width / 2, 56);
      if (streak > 1) {
        paint.font = `800 20px ${toonFont()}`;
        paint.fillText(`${streak} perfect in a row`, width / 2, 80);
      }
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (isOnControl(event) || (event.key !== " " && event.key !== "Enter")) return;
      event.preventDefault();
      if (!event.repeat) drop();
    };
    window.addEventListener("keydown", onKeyDown);
    canvas.addEventListener("pointerdown", drop);
    const stop = loop(step);
    return () => {
      stop();
      window.clearTimeout(timer);
      window.removeEventListener("keydown", onKeyDown);
      canvas.removeEventListener("pointerdown", drop);
    };
  }, [run]);

  function begin() {
    setOutcome(null);
    setRun(run + 1);
  }

  if (run === 0) return <Start slug="stack" onStart={begin} />;
  if (outcome) {
    return (
      <Result slug="stack" outcome={outcome} onAgain={begin}>
        <p>{outcome.score < 8 ? "More of a shed than a tower." : outcome.score < 20 ? "A respectable building." : "The neighbours have lost their view."}</p>
      </Result>
    );
  }
  return <canvas ref={canvasRef} className="play-canvas" aria-label="Stacking game. Press space or tap to drop the block." />;
}
