"use client";

import { useEffect, useRef, useState } from "react";
import { finish, isTyping, Result, Start, type Outcome } from "../shared";
import { sfx, startEngine } from "../sound";
import { fit, loop, sprite, toonFont, TOON } from "./canvas";

const FIRE_EVERY = 0.21;
const TRIPLE_FOR = 8; // seconds a star lasts

type Kind = "balloon" | "ufo" | "storm" | "star";
type Thing = { kind: Kind; x: number; y: number; home: number; age: number; speed: number; lives: number; hurt: number };
type Shot = { x: number; y: number; drift: number };
type Bit = { x: number; y: number; dx: number; dy: number; life: number; colour: string };

const SIZE: Record<Kind, number> = { balloon: 54, ufo: 70, storm: 96, star: 40 };
const HITS: Record<Kind, number> = { balloon: 1, ufo: 3, storm: Infinity, star: Infinity };
const WORTH: Record<Kind, number> = { balloon: 1, ufo: 5, storm: 0, star: 0 };

export default function SkyPatrol() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [run, setRun] = useState(0);
  const [end, setEnd] = useState<{ outcome: Outcome; by: Kind } | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || run === 0) return;
    const { paint, width, height } = fit(canvas);
    const drawPlane = sprite("sky-patrol");
    const draw = { balloon: sprite("balloon"), ufo: sprite("ufo"), storm: sprite("storm"), star: sprite("star") };
    const engine = startEngine("triangle", 0.07);
    const plane = { x: width / 2, y: height * 0.8, lean: 0 };
    const target = { x: plane.x, y: plane.y };
    const keys = new Set<string>();
    let things: Thing[] = [];
    let shots: Shot[] = [];
    let bits: Bit[] = [];
    let time = 0;
    let score = 0;
    let nextShot = 0.4;
    let nextThing = 0.6;
    let nextStar = 9;
    let triple = 0;
    let crashed = false;
    let timer = 0;

    const add = (kind: Kind) => {
      const edge = SIZE[kind] / 2 + 6;
      const x = edge + Math.random() * (width - edge * 2);
      const speed = { balloon: 95, ufo: 80, storm: 70, star: 100 }[kind] + Math.random() * 45 + Math.min(time * 1.7, 130);
      things.push({ kind, x, home: x, y: -60, age: Math.random() * 6, speed, lives: HITS[kind], hurt: 0 });
    };
    const burst = (x: number, y: number, colours: string[], many: number) => {
      for (let i = 0; i < many; i += 1) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 60 + Math.random() * 190;
        bits.push({ x, y, dx: Math.cos(angle) * speed, dy: Math.sin(angle) * speed, life: 1, colour: colours[i % colours.length] });
      }
    };

    const step = (seconds: number) => {
      time += seconds;
      triple = Math.max(triple - seconds, 0);

      if (!crashed) {
        const reach = 430 * seconds;
        const pressed = (...codes: string[]) => (codes.some((code) => keys.has(code)) ? 1 : 0);
        const dx = pressed("ArrowRight", "KeyD") - pressed("ArrowLeft", "KeyA");
        const dy = pressed("ArrowDown", "KeyS") - pressed("ArrowUp", "KeyW");
        if (dx || dy) {
          target.x = plane.x + dx * reach * 3;
          target.y = plane.y + dy * reach * 3;
        }
        target.x = Math.max(28, Math.min(width - 28, target.x));
        target.y = Math.max(60, Math.min(height - 34, target.y));
        const before = plane.x;
        plane.x += (target.x - plane.x) * Math.min(seconds * 11, 1);
        plane.y += (target.y - plane.y) * Math.min(seconds * 11, 1);
        plane.lean += (Math.max(-1, Math.min(1, (plane.x - before) / (seconds * 420 || 1))) - plane.lean) * Math.min(seconds * 10, 1);
        engine.set(88 + Math.abs(plane.lean) * 26);

        nextShot -= seconds;
        if (nextShot <= 0) {
          nextShot = FIRE_EVERY;
          for (const drift of triple > 0 ? [-130, 0, 130] : [0]) shots.push({ x: plane.x, y: plane.y - 34, drift });
          sfx("shoot");
        }
        nextThing -= seconds;
        if (nextThing <= 0) {
          // More of everything as time goes on, scaled so phones are not more crowded.
          nextThing = Math.max(0.66 - time * 0.007, 0.32) * (480 / Math.max(Math.min(width, 640), 340));
          const roll = Math.random();
          add(time > 8 && roll < 0.24 ? "ufo" : time > 14 && roll < 0.42 ? "storm" : "balloon");
        }
        nextStar -= seconds;
        if (nextStar <= 0) {
          nextStar = 15 + Math.random() * 7;
          add("star");
        }
      }

      shots.forEach((shot) => {
        shot.y -= 640 * seconds;
        shot.x += shot.drift * seconds;
      });
      things.forEach((thing) => {
        thing.age += seconds;
        thing.hurt = Math.max(thing.hurt - seconds * 6, 0);
        thing.y += thing.speed * seconds;
        const sway = { balloon: 16, ufo: 62, storm: 0, star: 26 }[thing.kind];
        const edge = SIZE[thing.kind] / 2;
        thing.x = Math.max(edge, Math.min(width - edge, thing.home + Math.sin(thing.age * 2.1) * sway));
      });

      for (const thing of things) {
        const reach = SIZE[thing.kind] * 0.44;
        if (thing.kind !== "star") {
          shots = shots.filter((shot) => {
            if (thing.lives <= 0 || Math.hypot(shot.x - thing.x, shot.y - thing.y) > reach + 6) return true;
            thing.lives -= 1;
            thing.hurt = 1;
            return false;
          });
          if (thing.lives <= 0) {
            score += WORTH[thing.kind];
            burst(thing.x, thing.y, thing.kind === "ufo" ? ["#9b7bff", "#8ff0c8", "#ffe14d"] : ["#ff6fb5", "#ffd1e8"], thing.kind === "ufo" ? 18 : 9);
            sfx(thing.kind === "ufo" ? "boom" : "pop");
          }
        }
        if (!crashed && thing.lives > 0 && Math.hypot(thing.x - plane.x, thing.y - plane.y) < reach * 0.82 + 17) {
          if (thing.kind === "star") {
            thing.lives = 0;
            triple = TRIPLE_FOR;
            burst(thing.x, thing.y, ["#ffe14d", "#fff"], 12);
            sfx("good");
          } else {
            crashed = true;
            engine.stop();
            burst(plane.x, plane.y, ["#ff5a5f", "#ffd23f", "#6d6a80"], 30);
            sfx("bad");
            const result = score;
            const by = thing.kind;
            timer = window.setTimeout(() => setEnd({ outcome: finish("sky-patrol", result), by }), 1200);
          }
        }
      }
      shots = shots.filter((shot) => shot.y > -20);
      things = things.filter((thing) => thing.lives > 0 && thing.y < height + 70);
      bits.forEach((bit) => {
        bit.x += bit.dx * seconds;
        bit.y += bit.dy * seconds;
        bit.life -= seconds * 1.7;
      });
      bits = bits.filter((bit) => bit.life > 0);

      paint.fillStyle = "#8fcbff";
      paint.fillRect(0, 0, width, height);
      paint.fillStyle = "rgba(255, 255, 255, 0.6)"; // clouds far below
      for (let i = 0; i < 6; i += 1) {
        const span = height + 140;
        const y = ((i * 173 + time * (40 + (i % 3) * 18)) % span) - 70;
        const x = (i * 137) % (width + 40);
        paint.beginPath();
        paint.arc(x, y, 20, 0, Math.PI * 2);
        paint.arc(x + 25, y - 9, 27, 0, Math.PI * 2);
        paint.arc(x + 54, y, 19, 0, Math.PI * 2);
        paint.fill();
      }
      shots.forEach((shot) => {
        paint.beginPath();
        paint.roundRect(shot.x - 4, shot.y - 10, 8, 20, 4);
        paint.fillStyle = "#ffe14d";
        paint.fill();
        paint.strokeStyle = TOON.ink;
        paint.lineWidth = 2.5;
        paint.stroke();
      });
      things.forEach((thing) => {
        const tilt = thing.kind === "star" ? Math.sin(thing.age * 4) * 0.3 : thing.hurt * Math.sin(time * 60) * 0.2;
        draw[thing.kind](paint, thing.x, thing.y, SIZE[thing.kind] * (1 + thing.hurt * 0.12), tilt);
      });
      if (!crashed) drawPlane(paint, plane.x, plane.y, 66, plane.lean * 0.4);
      bits.forEach((bit) => {
        paint.globalAlpha = Math.min(bit.life * 1.6, 1);
        paint.beginPath();
        paint.arc(bit.x, bit.y, 4 + bit.life * 4, 0, Math.PI * 2);
        paint.fillStyle = bit.colour;
        paint.fill();
        paint.strokeStyle = TOON.ink;
        paint.lineWidth = 2;
        paint.stroke();
      });
      paint.globalAlpha = 1;

      paint.font = `800 44px ${toonFont()}`;
      paint.textAlign = "center";
      paint.lineJoin = "round";
      paint.strokeStyle = TOON.ink;
      paint.lineWidth = 9;
      paint.strokeText(String(score), width / 2, 50);
      paint.fillStyle = "#fffaf0";
      paint.fillText(String(score), width / 2, 50);
      if (triple > 0) {
        paint.fillStyle = TOON.ink;
        paint.fillRect(width / 2 - 52, 62, 104, 11);
        paint.fillStyle = "#ffe14d";
        paint.fillRect(width / 2 - 49, 65, 98 * (triple / TRIPLE_FOR), 5);
      }
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (isTyping(event) || event.ctrlKey || event.metaKey || event.altKey) return;
      if (!/^(Arrow(Left|Right|Up|Down)|Key[WASD])$/.test(event.code)) return;
      event.preventDefault();
      keys.add(event.code);
    };
    const onKeyUp = (event: KeyboardEvent) => keys.delete(event.code);
    const onBlur = () => keys.clear();
    const onPointer = (event: PointerEvent) => {
      const box = canvas.getBoundingClientRect();
      target.x = event.clientX - box.left;
      // On a phone the plane flies above the finger, so you can see it.
      target.y = event.clientY - box.top - (event.pointerType === "touch" ? 64 : 0);
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    canvas.addEventListener("pointermove", onPointer);
    canvas.addEventListener("pointerdown", onPointer);
    const stop = loop(step);
    return () => {
      stop();
      engine.stop();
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

  if (run === 0) return <Start slug="sky-patrol" onStart={begin}>Take off</Start>;
  if (end) {
    return (
      <Result slug="sky-patrol" outcome={end.outcome} onAgain={begin}>
        <p>{end.by === "balloon" ? "Taken down by a party balloon. We won't tell anyone." : end.by === "ufo" ? "The aliens send their regards." : "That cloud was not as soft as it looked."}</p>
      </Result>
    );
  }
  return <canvas ref={canvasRef} className="play-canvas" aria-label="Flying game. Steer with your mouse, finger or the arrow keys. The plane fires by itself." />;
}
