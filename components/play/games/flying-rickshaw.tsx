"use client";

import { useEffect, useRef, useState } from "react";
import { artUrl } from "@/lib/play-art";
import { finish, isOnControl, Result, Start, type Outcome } from "../shared";
import { sfx } from "../sound";
import { fit, loop, toonFont, TOON } from "./canvas";

const GRAVITY = 1450;
const FLAP = -430;
const RADIUS = 17;
const TOWER = 66;
const PAINTS = ["#ff8fa3", "#ffd23f", "#9b7bff", "#5fd068", "#ff9f5a"];

type Tower = { x: number; gap: number; size: number; paint: string; passed: boolean; chai: boolean };

export default function FlyingRickshaw() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [run, setRun] = useState(0);
  const [outcome, setOutcome] = useState<Outcome | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || run === 0) return;
    const { paint, width, height } = fit(canvas);
    const ground = height - 34;
    const auto = { x: Math.min(width * 0.28, 170), y: height * 0.42, speed: 0 };
    const art = new Image();
    art.src = artUrl("flying-rickshaw", 240);
    let towers: Tower[] = [];
    let flying = false;
    let crashed = false;
    let score = 0;
    let made = 0;
    let travelled = 0;
    let time = 0;
    let cheer = 0;
    let timer = 0;

    const addTower = (x: number) => {
      const size = Math.max(178 - made * 1.6, 132);
      const room = ground - size - 90;
      towers.push({
        x,
        size,
        gap: 45 + Math.random() * Math.max(room, 0),
        paint: PAINTS[made % PAINTS.length],
        passed: false,
        chai: made > 1 && Math.random() < 0.4,
      });
      made += 1;
    };

    const flap = () => {
      if (crashed) return;
      flying = true;
      auto.speed = FLAP;
      sfx("flap");
    };

    const crash = () => {
      crashed = true;
      auto.speed = -320;
      sfx("bad");
      const result = score;
      timer = window.setTimeout(() => setOutcome(finish("flying-rickshaw", result)), 1000);
    };

    const outlined = (x: number, y: number, w: number, h: number, radius: number, fill: string) => {
      paint.beginPath();
      paint.roundRect(x, y, w, h, radius);
      paint.fillStyle = fill;
      paint.fill();
      paint.strokeStyle = TOON.ink;
      paint.lineWidth = 4;
      paint.stroke();
    };

    const drawTower = ({ x, gap, size, paint: fill }: Tower) => {
      const windows = (from: number, to: number) => {
        paint.fillStyle = "rgba(29, 26, 38, 0.75)";
        for (let y = from; y < to - 14; y += 30) {
          paint.fillRect(x + 14, y, 12, 15);
          paint.fillRect(x + TOWER - 26, y, 12, 15);
        }
      };
      outlined(x, -20, TOWER, gap + 4, 0, fill);
      windows(((gap - 40) % 30) - 20, gap - 24);
      outlined(x - 6, gap - 20, TOWER + 12, 20, 6, "#fffaf0");
      const low = gap + size;
      outlined(x, low + 4, TOWER, height - low, 0, fill);
      windows(low + 34, ground);
      outlined(x - 6, low, TOWER + 12, 20, 6, "#fffaf0");
    };

    const drawChai = (x: number, y: number) => {
      const bob = y + Math.sin(time * 5) * 4;
      paint.beginPath();
      paint.moveTo(x - 10, bob - 9);
      paint.lineTo(x + 10, bob - 9);
      paint.lineTo(x + 7, bob + 12);
      paint.lineTo(x - 7, bob + 12);
      paint.closePath();
      paint.fillStyle = "#d9803f";
      paint.fill();
      paint.strokeStyle = TOON.ink;
      paint.lineWidth = 3.5;
      paint.lineJoin = "round";
      paint.stroke();
      paint.lineWidth = 2.5;
      paint.lineCap = "round";
      paint.beginPath();
      for (const side of [-4, 4]) {
        paint.moveTo(x + side, bob - 15);
        paint.quadraticCurveTo(x + side + 4, bob - 19, x + side, bob - 24);
      }
      paint.stroke();
    };

    const step = (seconds: number) => {
      time += seconds;
      cheer = Math.max(cheer - seconds * 2, 0);
      const speed = Math.min(165 + made * 2.4, 255);

      if (flying) {
        auto.speed += GRAVITY * seconds;
        auto.y += auto.speed * seconds;
        if (auto.y < RADIUS) {
          auto.y = RADIUS;
          auto.speed = 0;
        }
      } else {
        auto.y = height * 0.42 + Math.sin(time * 4) * 8;
      }

      if (flying && !crashed) {
        travelled += speed * seconds;
        towers.forEach((tower) => { tower.x -= speed * seconds; });
        towers = towers.filter((tower) => tower.x > -TOWER - 20);
        const last = towers.at(-1);
        if (!last || last.x < width - 235) addTower(last ? last.x + 235 + Math.random() * 30 : width + 60);

        for (const tower of towers) {
          const middle = tower.x + TOWER / 2;
          if (tower.chai && Math.hypot(middle - auto.x, tower.gap + tower.size / 2 - auto.y) < 34) {
            tower.chai = false;
            score += 2;
            cheer = 1;
            sfx("good");
          }
          if (!tower.passed && middle < auto.x) {
            tower.passed = true;
            score += 1;
            sfx("pop");
          }
          const beside = auto.x + RADIUS > tower.x - 2 && auto.x - RADIUS < tower.x + TOWER + 2;
          if (!crashed && beside && (auto.y - RADIUS < tower.gap || auto.y + RADIUS > tower.gap + tower.size)) crash();
        }
      }
      if (auto.y > ground - RADIUS) {
        if (!crashed) crash();
        auto.y = ground - RADIUS;
        auto.speed = 0;
      }

      paint.clearRect(0, 0, width, height);
      paint.fillStyle = "rgba(255, 255, 255, 0.85)"; // clouds
      for (let i = 0; i < 5; i += 1) {
        const span = width + 160;
        const x = ((((i * 211 - travelled * 0.15) % span) + span) % span) - 80;
        const y = 50 + ((i * 67) % 150);
        paint.beginPath();
        paint.arc(x, y, 18, 0, Math.PI * 2);
        paint.arc(x + 22, y - 8, 23, 0, Math.PI * 2);
        paint.arc(x + 46, y, 17, 0, Math.PI * 2);
        paint.fill();
      }
      towers.forEach((tower) => {
        drawTower(tower);
        if (tower.chai) drawChai(tower.x + TOWER / 2, tower.gap + tower.size / 2);
      });

      outlined(-10, ground, width + 20, 60, 0, "#6d6a80"); // the road
      paint.fillStyle = TOON.yellow;
      for (let x = -(travelled % 60); x < width; x += 60) paint.fillRect(x, ground + 15, 30, 5);

      if (art.complete && art.naturalWidth) {
        paint.save();
        paint.translate(auto.x, auto.y);
        paint.rotate(crashed ? time * 9 : Math.max(-0.35, Math.min(auto.speed / 900, 0.7)));
        paint.drawImage(art, -31, -33, 62, 62);
        paint.restore();
      }

      paint.textAlign = "center";
      paint.fillStyle = TOON.ink;
      paint.font = `800 54px ${toonFont()}`;
      paint.fillText(flying ? String(score) : "Tap to fly!", width / 2, 64);
      if (cheer > 0) {
        paint.globalAlpha = Math.min(cheer * 2, 1);
        paint.font = `800 24px ${toonFont()}`;
        paint.fillText("Chai! +2", auto.x, auto.y - 44 - (1 - cheer) * 24);
        paint.globalAlpha = 1;
      }
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (isOnControl(event) || !["Space", "ArrowUp", "Enter"].includes(event.code)) return;
      event.preventDefault();
      if (!event.repeat) flap();
    };
    window.addEventListener("keydown", onKeyDown);
    canvas.addEventListener("pointerdown", flap);
    const stop = loop(step);
    return () => {
      stop();
      window.clearTimeout(timer);
      window.removeEventListener("keydown", onKeyDown);
      canvas.removeEventListener("pointerdown", flap);
    };
  }, [run]);

  function begin() {
    setOutcome(null);
    setRun(run + 1);
  }

  if (run === 0) return <Start slug="flying-rickshaw" onStart={begin}>Start the meter</Start>;
  if (outcome) {
    return (
      <Result slug="flying-rickshaw" outcome={outcome} onAgain={begin}>
        <p>{outcome.score < 8 ? "The passenger would like to get off now." : outcome.score < 20 ? "Bumpy, but the meter kept running." : "Airlines are calling."}</p>
      </Result>
    );
  }
  return <canvas ref={canvasRef} className="play-canvas" aria-label="Flying game. Press space or tap to flap, and fly between the buildings." />;
}
