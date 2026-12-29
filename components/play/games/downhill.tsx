"use client";

import { useEffect, useRef, useState } from "react";
import { finish, isTyping, Result, Start, type Outcome } from "../shared";
import { sfx } from "../sound";
import { artUrl } from "@/lib/play-art";
import { fit, loop, toonFont, TOON } from "./canvas";

const PIXELS_PER_METRE = 12;
const YETI_AT = 600;

type Thing = { x: number; y: number; kind: "tree" | "rock"; size: number };
type Paint = CanvasRenderingContext2D;

function drawTree(paint: Paint, { x, y, size }: Thing) {
  paint.strokeStyle = TOON.ink;
  paint.lineWidth = 3;
  paint.lineJoin = "round";
  paint.fillStyle = "#a9683c";
  paint.fillRect(x - 4, y - 5, 8, 11);
  paint.strokeRect(x - 4, y - 5, 8, 11);
  for (let tier = 0; tier < 3; tier += 1) {
    const base = y - 4 - tier * size * 0.42;
    const half = size * (0.62 - tier * 0.13);
    paint.beginPath();
    paint.moveTo(x, base - size * 0.75);
    paint.lineTo(x + half, base);
    paint.lineTo(x - half, base);
    paint.closePath();
    paint.fillStyle = TOON.green;
    paint.fill();
    paint.stroke();
  }
}

function drawRock(paint: Paint, { x, y, size }: Thing) {
  paint.beginPath();
  paint.moveTo(x - size * 0.6, y);
  paint.lineTo(x - size * 0.35, y - size * 0.5);
  paint.lineTo(x + size * 0.15, y - size * 0.65);
  paint.lineTo(x + size * 0.6, y);
  paint.closePath();
  paint.fillStyle = TOON.grey;
  paint.fill();
  paint.strokeStyle = TOON.ink;
  paint.lineWidth = 3;
  paint.lineJoin = "round";
  paint.stroke();
}

function drawSkier(paint: Paint, x: number, y: number, lean: number, fallen: boolean) {
  const limb = (colour: string, width: number, points: number[]) => {
    paint.strokeStyle = colour;
    paint.lineWidth = width;
    paint.beginPath();
    for (let i = 0; i < points.length; i += 4) {
      paint.moveTo(points[i], points[i + 1]);
      paint.lineTo(points[i + 2], points[i + 3]);
    }
    paint.stroke();
  };
  paint.save();
  paint.translate(x, y);
  paint.rotate(fallen ? 1.4 : -lean * 0.6);
  paint.lineCap = "round";
  const skis = [-6, -8, -6, 12, 6, -8, 6, 12];
  limb(TOON.ink, 8, skis);
  limb(TOON.yellow, 3.5, skis);
  limb(TOON.ink, 17, [0, -4, 0, -12]);
  limb(TOON.red, 11, [0, -4, 0, -12]);
  paint.strokeStyle = TOON.ink;
  paint.lineWidth = 3;
  paint.beginPath(); // face
  paint.arc(0, -24, 9, 0, Math.PI * 2);
  paint.fillStyle = "#f6cfa0";
  paint.fill();
  paint.stroke();
  paint.beginPath(); // hat
  paint.arc(0, -26, 9, Math.PI, 0);
  paint.closePath();
  paint.fillStyle = "#4c7dff";
  paint.fill();
  paint.stroke();
  paint.fillStyle = TOON.ink;
  paint.beginPath();
  if (fallen) paint.arc(0, -20, 2.5, 0, Math.PI * 2);
  paint.arc(-3, -22, 1.5, 0, Math.PI * 2);
  paint.arc(3, -22, 1.5, 0, Math.PI * 2);
  paint.fill();
  paint.restore();
}

export default function Downhill() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [run, setRun] = useState(0);
  const [end, setEnd] = useState<{ outcome: Outcome; eaten: boolean } | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || run === 0) return;
    const { paint, width, height } = fit(canvas);
    const yetiArt = new Image();
    yetiArt.src = artUrl("downhill", 240);
    const skier = { x: width / 2, y: height * 0.4, lean: 0 };
    const yeti = { x: 0, y: 0, awake: false };
    const keys = new Set<string>();
    const tracks: { x: number; y: number }[] = [];
    let things: Thing[] = [];
    let pointer: number | null = null;
    let travelled = 0; // pixels
    let nextRow = 0;
    let time = 0;
    let fallen = 0;
    let eaten = false;
    let turned = 0;
    let timer = 0;

    const addRow = (y: number) => {
      const crowd = Math.min(0.55 + travelled / 45000, 1.1) * (width / 300);
      const many = Math.floor(crowd) + (Math.random() < crowd % 1 ? 1 : 0);
      for (let i = 0; i < many; i += 1) {
        const tree = Math.random() < 0.75;
        things.push({
          x: Math.random() * width,
          y: y + Math.random() * 50,
          kind: tree ? "tree" : "rock",
          size: tree ? 24 + Math.random() * 14 : 20 + Math.random() * 8,
        });
      }
    };
    for (let y = height * 0.75; y < height + 60; y += 60) addRow(y);

    const drawYeti = () => {
      if (!yetiArt.complete || !yetiArt.naturalWidth) return;
      paint.save();
      paint.translate(yeti.x, yeti.y);
      paint.rotate(Math.sin(time * 14) * 0.12);
      paint.drawImage(yetiArt, -40, -68, 80, 80);
      paint.restore();
    };

    const crash = (byYeti: boolean) => {
      fallen = time;
      sfx(byYeti ? "boom" : "bad");
      eaten = byYeti;
      const outcome = finish("downhill", Math.round(travelled / PIXELS_PER_METRE));
      timer = window.setTimeout(() => setEnd({ outcome, eaten: byYeti }), 900);
    };

    const step = (seconds: number) => {
      time += seconds;

      if (!fallen) {
        let wish = 0;
        if (keys.has("ArrowLeft") || keys.has("KeyA")) wish -= 1;
        if (keys.has("ArrowRight") || keys.has("KeyD")) wish += 1;
        if (wish) pointer = null;
        else if (pointer !== null) wish = Math.max(-1, Math.min(1, (pointer - skier.x) / 45));
        const turn = Math.abs(wish) > 0.6 ? Math.sign(wish) : 0;
        if (turn && turn !== turned) sfx("move");
        turned = turn;
        skier.lean += (wish - skier.lean) * Math.min(seconds * 9, 1);

        const metres = travelled / PIXELS_PER_METRE;
        const top = Math.min(230 + metres * 0.16, 460);
        const down = top * (1 - Math.abs(skier.lean) * 0.28) * seconds;
        skier.x = Math.max(12, Math.min(width - 12, skier.x + skier.lean * top * 0.85 * seconds));
        travelled += down;
        nextRow += down;

        things.forEach((thing) => { thing.y -= down; });
        things = things.filter((thing) => thing.y > -60);
        tracks.forEach((track) => { track.y -= down; });
        tracks.push({ x: skier.x, y: skier.y + 6 });
        while (tracks.length && tracks[0].y < -10) tracks.shift();
        while (nextRow > 60) {
          nextRow -= 60;
          addRow(height + 60);
        }

        if (!yeti.awake && metres > YETI_AT) {
          yeti.awake = true;
          sfx("roar");
          yeti.x = skier.x < width / 2 ? width * 0.8 : width * 0.2;
          yeti.y = -70;
        }
        if (yeti.awake) {
          // At first only turning lets it gain. Later nobody outruns it.
          const pace = top * Math.min(0.96 + (metres - YETI_AT) / 6000, 1.08);
          yeti.y = Math.max(yeti.y + pace * seconds - down, -70);
          yeti.x += Math.max(-1, Math.min(1, (skier.x - yeti.x) / 20)) * top * 0.45 * seconds;
          if (Math.abs(yeti.x - skier.x) < 22 && Math.abs(yeti.y - skier.y) < 22) crash(true);
        }
        if (!fallen && things.some((thing) =>
          Math.abs(thing.x - skier.x) < (thing.kind === "tree" ? 9 : thing.size * 0.45) + 4
          && thing.y > skier.y - 4 && thing.y - 10 < skier.y + 8)) crash(false);
      }

      paint.fillStyle = TOON.snow;
      paint.fillRect(0, 0, width, height);
      paint.strokeStyle = TOON.shade;
      paint.lineWidth = 3;
      for (const side of [-5, 5]) {
        paint.beginPath();
        tracks.forEach((track, index) => (index ? paint.lineTo(track.x + side, track.y) : paint.moveTo(track.x + side, track.y)));
        paint.stroke();
      }
      const inFront = things.filter((thing) => thing.y > skier.y + 6);
      const draw = (thing: Thing) => (thing.kind === "tree" ? drawTree : drawRock)(paint, thing);
      things.filter((thing) => !inFront.includes(thing)).forEach(draw);
      if (!eaten) drawSkier(paint, skier.x, skier.y, skier.lean, fallen > 0);
      if (yeti.awake) drawYeti();
      inFront.sort((a, b) => a.y - b.y).forEach(draw);

      paint.font = `800 22px ${toonFont()}`;
      paint.fillStyle = TOON.ink;
      paint.textAlign = "left";
      paint.fillText(`${Math.round(travelled / PIXELS_PER_METRE)} m`, 14, 26);
      if (yeti.awake && !fallen && yeti.y < -10) {
        paint.fillStyle = "#d42f45";
        paint.textAlign = "center";
        paint.fillText("Something is behind you", width / 2, 26);
      }
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (isTyping(event) || !/^(Arrow(Left|Right|Up|Down)|Key[AD])$/.test(event.code)) return;
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      event.preventDefault();
      keys.add(event.code);
    };
    const onKeyUp = (event: KeyboardEvent) => keys.delete(event.code);
    const onBlur = () => keys.clear();
    const onPointer = (event: globalThis.PointerEvent) => {
      pointer = event.clientX - canvas.getBoundingClientRect().left;
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    canvas.addEventListener("pointermove", onPointer);
    canvas.addEventListener("pointerdown", onPointer);
    const stop = loop(step);
    return () => {
      stop();
      window.clearTimeout(timer);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
      canvas.removeEventListener("pointermove", onPointer);
      canvas.removeEventListener("pointerdown", onPointer);
    };
  }, [run]);

  function begin() {
    setEnd(null);
    setRun(run + 1);
  }

  if (run === 0) return <Start slug="downhill" onStart={begin}>Start skiing</Start>;
  if (end) {
    return (
      <Result slug="downhill" outcome={end.outcome} onAgain={begin}>
        <p>{end.eaten ? "The yeti says thank you for the meal." : "You hit something that was not going to move."}</p>
      </Result>
    );
  }
  return <canvas ref={canvasRef} className="play-canvas" aria-label="Ski game. Steer with the left and right arrow keys or by pointing." />;
}
