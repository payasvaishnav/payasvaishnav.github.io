"use client";

import { useEffect, useRef, useState } from "react";
import { finish, isOnControl, Result, Start, type Outcome } from "../shared";
import { sfx } from "../sound";
import { fit, loop, sprite, toonFont, TOON } from "./canvas";

const FLIGHT = 0.42; // seconds from boot to net
type Stage = "side" | "height" | "fly" | "goal" | "miss";
type Miss = "saved" | "post" | "wide" | "over";

const SAY: Record<Miss, string> = { saved: "SAVED!", post: "OFF THE POST!", wide: "WIDE!", over: "OVER THE BAR!" };
const NOTE: Record<Miss, string> = {
  saved: "The keeper read you like a menu.",
  post: "The post would like some credit.",
  wide: "Someone in row F has a new ball.",
  over: "That one is in orbit now.",
};
const CHEERS = ["GOAL!", "TOP BINS!", "GET IN!", "WHAT A HIT!", "NO CHANCE!"];

/** Goes from -1 to 1 and back, once every `period` seconds. */
const sweep = (time: number, period: number) => Math.abs(((time / period) % 1) * 4 - 2) - 1;

export default function SpotKick() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [run, setRun] = useState(0);
  const [end, setEnd] = useState<{ outcome: Outcome; how: Miss } | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || run === 0) return;
    const { paint, width, height } = fit(canvas);
    const half = Math.min(width * 0.41, height * 0.58, 330); // half the goal's width
    const tall = half * 0.74;
    const line = Math.min(height * 0.62, height * 0.2 + tall + 40); // where the goal stands
    const middle = width / 2;
    const spot = { x: middle, y: height - Math.max(height * 0.1, 42) };
    const ballSize = Math.min(half * 0.4, 84);
    const drawBall = sprite("spot-kick");

    let stage: Stage = "side";
    let clock = 0;
    let time = 0;
    let goals = 0;
    // In goal units: x from -1 (left post) to 1, y from 0 (ground) to 1 (bar).
    const aim = { x: 0, y: 0 };
    const keeper = { x: 0, dive: 0, beat: Math.random() * 6, y: 0 };
    let how: Miss = "saved";
    let cheer = "";
    let timer = 0;

    const speed = () => Math.min(1 + goals * 0.075, 2.3);

    const press = () => {
      if (stage === "side") {
        if (clock < 0.12) return;
        stage = "height";
        clock = 0;
        sfx("tick");
      } else if (stage === "height") {
        stage = "fly";
        clock = 0;
        sfx("pop");
        // The keeper covers more of the goal each time, but never the far corners.
        const reach = Math.min(0.5 + goals * 0.022, 0.84) * (1 - Math.max(aim.y - 0.35, 0) * 0.42);
        const off = aim.x - keeper.x;
        const onPost = Math.abs(Math.abs(aim.x) - 1) < 0.035 && aim.y < 1.03;
        const onBar = Math.abs(aim.y - 1) < 0.035 && Math.abs(aim.x) < 1.03;
        how = onPost || onBar ? "post" : aim.y > 1 ? "over" : Math.abs(aim.x) > 1 ? "wide" : "saved";
        const good = how === "saved" && Math.abs(off) > reach;
        keeper.dive = Math.sign(off || 1) * Math.min(Math.abs(off), reach);
        keeper.y = Math.min(aim.y, 0.8);
        cheer = good ? (aim.y > 0.72 && Math.abs(aim.x) > 0.7 ? CHEERS[1] : CHEERS[[0, 2, 3, 4][goals % 4]]) : "";
      }
    };

    const arrive = () => {
      clock = 0;
      if (cheer) {
        stage = "goal";
        goals += 1;
        sfx("good");
        sfx("cheer");
        return;
      }
      stage = "miss";
      sfx(how === "post" ? "boom" : "bad");
      const total = goals;
      const reason = how;
      timer = window.setTimeout(() => setEnd({ outcome: finish("spot-kick", total), how: reason }), 1500);
    };

    const stroke = (points: number[], colour: string, thick: number) => {
      paint.strokeStyle = colour;
      paint.lineWidth = thick;
      paint.beginPath();
      paint.moveTo(points[0], points[1]);
      for (let i = 2; i < points.length; i += 2) paint.lineTo(points[i], points[i + 1]);
      paint.stroke();
    };
    const limb = (points: number[], colour: string, thick: number) => {
      stroke(points, TOON.ink, thick + 6);
      stroke(points, colour, thick);
    };
    const disc = (x: number, y: number, radius: number, fill: string, thick = 3) => {
      paint.beginPath();
      paint.arc(x, y, radius, 0, Math.PI * 2);
      paint.fillStyle = fill;
      paint.fill();
      if (!thick) return;
      paint.strokeStyle = TOON.ink;
      paint.lineWidth = thick;
      paint.stroke();
    };
    const write = (text: string, x: number, y: number, size: number, fill = "#fffaf0") => {
      paint.font = `800 ${size}px ${toonFont()}`;
      paint.textAlign = "center";
      paint.strokeStyle = TOON.ink;
      paint.lineWidth = size / 5;
      paint.strokeText(text, x, y);
      paint.fillStyle = fill;
      paint.fillText(text, x, y);
    };
    const inGoal = (x: number, y: number) => ({ x: middle + x * half, y: line - y * tall });

    const drawKeeper = () => {
      const flying = stage === "fly" ? Math.min(clock / FLIGHT, 1) : stage === "goal" || stage === "miss" ? 1 : 0;
      const eased = 1 - (1 - flying) ** 2;
      const lean = Math.min(Math.abs(keeper.dive) / 0.5, 1) * Math.sign(keeper.dive) * eased;
      const falling = stage === "goal" || stage === "miss" ? Math.min(clock * 2, 1) : 0;
      const up = keeper.y * tall * 0.5 * eased * Math.abs(lean) * (1 - falling);
      const size = half / 190;
      paint.save();
      // The hands lead, so the body stops short of the ball.
      paint.translate(middle + (keeper.x + keeper.dive * eased * 0.62) * half, line - up);
      paint.scale(size, size);
      paint.translate(0, -34);
      paint.rotate(lean * 1.15);
      paint.translate(0, 34);
      const bob = flying ? 0 : Math.abs(Math.sin(time * 6)) * 5;
      limb([0, -40 - bob, -14, 0], "#4a4661", 9);
      limb([0, -40 - bob, 14, 0], "#4a4661", 9);
      limb([0, -46 - bob, 0, -74 - bob], "#5fd068", 24);
      const reach = 24 + eased * 14;
      const lift = -74 - bob - eased * 34;
      for (const side of [-1, 1]) {
        limb([side * 10, -78 - bob, side * reach, lift + (flying ? 0 : 6)], "#5fd068", 8);
        disc(side * reach, lift + (flying ? 0 : 6), 9, "#ff8a1f");
      }
      const y = -102 - bob;
      disc(0, y, 18, "#e8b288");
      paint.beginPath();
      paint.arc(0, y - 3, 18, Math.PI, 0);
      paint.closePath();
      paint.fillStyle = "#4a3428";
      paint.fill();
      paint.stroke();
      const look = Math.max(-1, Math.min(1, (stage === "side" || stage === "height" ? aim.x - keeper.x : keeper.dive) * 1.5)) * 3;
      for (const side of [-1, 1]) {
        disc(side * 7, y + 3, 5.5, "#fff", 2);
        disc(side * 7 + look, y + 4, 2.3, TOON.ink, 0);
      }
      paint.restore();
    };

    const step = (seconds: number) => {
      time += seconds;
      clock += seconds;

      if (stage === "side") {
        aim.x = sweep(time * speed(), 2.5) * 1.12;
        keeper.x += (Math.sin(time * 1.5 * speed() + keeper.beat) * 0.5 - keeper.x) * Math.min(seconds * 6, 1);
      } else if (stage === "height") {
        aim.y = (1 - sweep(clock * speed() + 0.55, 1.1 * 2)) * 0.5 * 1.18 + 0.02;
        // He has seen where you are looking, so do not hang about.
        const step = (0.16 + goals * 0.018) * seconds;
        keeper.x += Math.max(-step, Math.min(step, aim.x - keeper.x));
      } else if (stage === "fly" && clock >= FLIGHT) arrive();
      else if (stage === "goal" && clock > 1.25) {
        stage = "side";
        clock = 0;
        keeper.dive = 0;
        keeper.beat = Math.random() * 6;
        sfx("move");
      }

      paint.lineCap = "round";
      paint.lineJoin = "round";

      // Stadium
      paint.fillStyle = "#6a5a9e";
      paint.fillRect(0, 0, width, line);
      const joy = stage === "goal" ? 1 - clock / 1.6 : 0;
      const columns = Math.ceil(width / 19) + 1;
      for (let i = 0; i < columns * Math.ceil(line / 19); i += 1) {
        const row = Math.floor(i / columns);
        const jump = joy ? Math.abs(Math.sin(time * 9 + i * 1.7)) * 9 * joy : Math.sin(time * 2 + i);
        disc((i % columns) * 19 + (row % 2) * 9, row * 19 + 8 - jump, 7, ["#ff8fa3", "#ffd23f", "#8fd3ff", "#fffaf0", "#b9a5ff"][(i * 7 + row) % 5], 0);
      }
      paint.fillStyle = "rgba(40, 28, 80, 0.52)"; // so the goal stands out
      paint.fillRect(0, 0, width, line);
      paint.fillStyle = "#7fd06b";
      paint.fillRect(0, line - 6, width, height);
      paint.fillStyle = "#6fbf5d";
      for (let i = 0; i < 4; i += 1) {
        const y = line + (height - line) * [0.05, 0.28, 0.58, 0.95][i];
        paint.fillRect(0, y, width, (height - line) * [0.1, 0.14, 0.18, 0.1][i]);
      }
      stroke([0, line - 4, width, line - 4], TOON.ink, 4);
      stroke([middle - half * 1.45, line + 2, middle - half * 1.8, line + (height - line) * 0.45, middle + half * 1.8, line + (height - line) * 0.45, middle + half * 1.45, line + 2], "#fffaf0", 4);
      paint.beginPath();
      paint.ellipse(spot.x, spot.y + ballSize * 0.42, 16, 5, 0, 0, Math.PI * 2);
      paint.fillStyle = "#fffaf0";
      paint.fill();

      // Net, bulging where the ball went in
      const bulge = stage === "goal" ? Math.sin(Math.min(clock * 7, Math.PI)) * 16 : 0;
      const hit = inGoal(aim.x, aim.y);
      const knot = (u: number, v: number) => {
        const at = inGoal(u * 0.96, v * 0.96);
        const near = Math.max(1 - Math.hypot(at.x - hit.x, at.y - hit.y) / (half * 0.5), 0);
        return [at.x + (at.x - hit.x) * near * bulge * 0.03, at.y - near * bulge];
      };
      for (let i = -8; i <= 8; i += 1) stroke(Array.from({ length: 7 }, (_, j) => knot(i / 8, j / 6)).flat(), "rgba(255, 250, 240, 0.75)", 1.6);
      for (let j = 0; j <= 6; j += 1) stroke(Array.from({ length: 17 }, (_, i) => knot((i - 8) / 8, j / 6)).flat(), "rgba(255, 250, 240, 0.75)", 1.6);
      const thick = Math.max(half * 0.035, 6);
      limb([middle - half, line, middle - half, line - tall, middle + half, line - tall, middle + half, line], "#fffaf0", thick);

      const landed = stage === "goal" || stage === "miss";
      const behind = stage === "goal" || (landed && (how === "over" || how === "wide"));
      const t = stage === "fly" ? clock / FLIGHT : landed ? 1 : 0;
      const target = inGoal(aim.x, aim.y);
      const from = { x: spot.x, y: spot.y };
      const curl = Math.sin(t * Math.PI) * (aim.x > 0 ? 1 : -1) * half * 0.12;
      let bx = from.x + (target.x - from.x) * t + curl;
      let by = from.y + (target.y - from.y) * t - Math.sin(t * Math.PI) * height * 0.05;
      let size = ballSize * (1 - t * 0.55);
      if (stage === "goal") by = Math.min(target.y + clock * clock * 700, line - size * 0.4);
      if (stage === "miss" && (how === "over" || how === "wide")) {
        size *= Math.max(1 - clock * 1.6, 0);
        bx += (target.x - from.x) * clock * 0.9;
        by -= clock * height * 0.25;
      }
      if (stage === "miss" && (how === "saved" || how === "post")) {
        bx += -Math.sign(aim.x || 1) * clock * half * (how === "post" ? 0.7 : 0.35);
        by = Math.min(target.y - clock * 60 + clock * clock * 620, line + 26);
      }
      if (behind) drawBall(paint, bx, by, size, clock * 5);
      drawKeeper();

      // Aim
      if (stage === "side" || stage === "height") {
        const at = inGoal(aim.x, stage === "side" ? 0.5 : aim.y);
        paint.setLineDash([9, 9]);
        if (stage === "side") stroke([at.x, line, at.x, line - tall * 1.12], "#ffe14d", 4);
        else stroke([middle - half * 1.05, at.y, middle + half * 1.05, at.y], "rgba(255, 225, 77, 0.6)", 3);
        paint.setLineDash([]);
        const r = Math.max(half * 0.075, 13);
        disc(at.x, at.y, r, "rgba(255, 90, 95, 0.35)", 0);
        paint.beginPath();
        paint.arc(at.x, at.y, r, 0, Math.PI * 2);
        paint.strokeStyle = TOON.ink;
        paint.lineWidth = 8;
        paint.stroke();
        paint.strokeStyle = "#ffe14d";
        paint.lineWidth = 4;
        paint.stroke();
      }
      if (!behind) drawBall(paint, bx, by, size, t * 14 * (aim.x > 0 ? 1 : -1));

      write(String(goals), middle, Math.min(height * 0.12, 50), Math.min(height * 0.11, 44));
      const words = line + (height - line) * 0.4;
      if (stage === "goal" || stage === "miss") {
        const text = stage === "goal" ? cheer : SAY[how];
        write(text, middle, words, Math.min(54, width / (text.length * 0.68)) * (1 + Math.max(0.2 - clock, 0) * 2), stage === "goal" ? "#ffe14d" : "#ff8f95");
      } else if (goals < 2 && stage !== "fly") {
        write(stage === "side" ? "Tap to pick a side" : "Tap to pick the height", middle, words, Math.min(24, width / 15));
      }
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (isOnControl(event) || !["Space", "Enter"].includes(event.code)) return;
      event.preventDefault();
      if (!event.repeat) press();
    };
    window.addEventListener("keydown", onKeyDown);
    canvas.addEventListener("pointerdown", press);
    sfx("move");
    const stop = loop(step);
    return () => {
      stop();
      window.clearTimeout(timer);
      window.removeEventListener("keydown", onKeyDown);
      canvas.removeEventListener("pointerdown", press);
    };
  }, [run]);

  function begin() {
    setEnd(null);
    setRun(run + 1);
  }

  if (run === 0) return <Start slug="spot-kick" onStart={begin}>Take the penalty</Start>;
  if (end) {
    return (
      <Result slug="spot-kick" outcome={end.outcome} onAgain={begin}>
        <p>{NOTE[end.how]}</p>
      </Result>
    );
  }
  return <canvas ref={canvasRef} className="play-canvas" aria-label="Penalty game. Press space or tap once to pick a side, and again to pick the height." />;
}
