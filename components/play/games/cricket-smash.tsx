"use client";

import { useEffect, useRef, useState } from "react";
import { finish, isOnControl, Result, Start, type Outcome } from "../shared";
import { sfx } from "../sound";
import { fit, loop, toonFont, TOON } from "./canvas";

const RUN_UP = 0.95; // seconds
// How far off the perfect moment a swing may be, in seconds, and what it is worth.
const SHOTS: [within: number, runs: number, call: string][] = [
  [0.042, 6, "SIX!"],
  [0.085, 4, "FOUR!"],
  [0.125, 2, "Two runs"],
  [0.165, 1, "Quick single"],
];

type Stage = "runup" | "ball" | "hit" | "out";

export default function CricketSmash() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [run, setRun] = useState(0);
  const [end, setEnd] = useState<{ outcome: Outcome; balls: number } | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || run === 0) return;
    const { paint, width, height } = fit(canvas);
    const ground = height - Math.max(height * 0.2, 60);
    const size = Math.min(width / 390, height / 400, 1.25); // everything scales with the screen
    const batter = { x: Math.max(width * 0.2, 74 * size) };
    const batX = batter.x + 34 * size;
    const bowlerX = width - Math.max(width * 0.12, 38);
    const crowd = Array.from({ length: Math.ceil(width / 17) * 4 }, (_, index) => ({
      x: (index % Math.ceil(width / 17)) * 17 + (Math.floor(index / Math.ceil(width / 17)) % 2) * 8,
      y: height * 0.2 + Math.floor(index / Math.ceil(width / 17)) * 17,
      colour: ["#ff8fa3", "#ffd23f", "#8fd3ff", "#fffaf0", "#b9a5ff"][(index * 7) % 5],
      beat: (index * 37) % 10,
    }));

    let stage: Stage = "runup";
    let clock = 0; // seconds in this stage
    let time = 0;
    let flight = 1; // seconds the ball takes to reach the bat
    let bounce = 0.68; // where along the way it lands
    let lift = 34; // how high it is at the bat
    let swungAt: number | null = null;
    let sound = false;
    let score = 0;
    let balls = 0;
    let runs = 0;
    let call = "";
    let joy = 0;
    let timer = 0;

    const nextBall = () => {
      stage = "runup";
      clock = 0;
      swungAt = null;
      sound = false;
      // Quicker as the innings goes on, with a sneaky slower one now and then.
      const slower = Math.random() < 0.22 ? 1.3 : 1;
      flight = Math.max(1.12 - balls * 0.022, 0.6) * (0.94 + Math.random() * 0.12) * slower;
      bounce = 0.58 + Math.random() * 0.2;
      lift = (24 + Math.random() * 26) * size;
    };
    nextBall();

    const swing = () => {
      if (stage !== "ball" || swungAt !== null) return;
      swungAt = clock;
      const off = Math.abs(clock - flight);
      const shot = SHOTS.find(([within]) => off <= within);
      if (!shot) {
        sfx("move");
        return;
      }
      [, runs, call] = shot;
      const before = score;
      score += runs;
      balls += 1;
      if (Math.floor(score / 50) > Math.floor(before / 50)) call = `${Math.floor(score / 50) * 50} UP!`;
      joy = runs >= 4 ? 1 : 0.25;
      stage = "hit";
      clock = 0;
      sfx(runs >= 4 ? "good" : "pop");
      if (runs >= 4) sfx("cheer");
    };

    const line = (points: number[], colour: string, thick: number) => {
      paint.strokeStyle = colour;
      paint.lineWidth = thick;
      paint.beginPath();
      paint.moveTo(points[0], points[1]);
      for (let i = 2; i < points.length; i += 2) paint.lineTo(points[i], points[i + 1]);
      paint.stroke();
    };
    const limb = (points: number[], colour: string, thick: number) => {
      line(points, TOON.ink, thick + 6);
      line(points, colour, thick);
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
    const face = (x: number, y: number, look: number, hat: string, worried: boolean) => {
      disc(x, y, 14, "#d99a6c");
      paint.beginPath();
      paint.arc(x, y - 2, 14.5, Math.PI, 0);
      paint.closePath();
      paint.fillStyle = hat;
      paint.fill();
      paint.strokeStyle = TOON.ink;
      paint.lineWidth = 3;
      paint.stroke();
      disc(x + look * 5 - 4, y + 3, 4, "#fff", 2);
      disc(x + look * 5 + 5, y + 3, 4, "#fff", 2);
      disc(x + look * 7 - 4, y + 3, 1.7, TOON.ink, 0);
      disc(x + look * 7 + 5, y + 3, 1.7, TOON.ink, 0);
      if (worried) disc(x + look * 5, y + 10, 2.5, TOON.ink, 0);
    };

    /** The ball's place `t` of the way (0 to 1) from hand to bat; it keeps going past 1. */
    const ballAt = (t: number) => {
      const fromX = bowlerX - 16 * size;
      const fromY = ground - 84 * size;
      const x = fromX + (batX - fromX) * t;
      const low = ground - 7;
      const y = t < bounce
        ? fromY + (low - fromY) * (t / bounce) ** 2
        : low - (lift + 6) * Math.sin(Math.min(((t - bounce) / (1 - bounce)) * 0.5, 0.8) * Math.PI);
      return { x, y };
    };

    const step = (seconds: number) => {
      time += seconds;
      clock += seconds;
      joy = Math.max(joy - seconds * 0.6, 0);
      let ball: { x: number; y: number } | null = null;

      if (stage === "runup" && clock >= RUN_UP) {
        stage = "ball";
        clock = 0;
        sfx("move");
      }
      if (stage === "ball") {
        ball = ballAt(clock / flight);
        const stumps = batter.x - 24 * size;
        if (ball.x <= stumps) {
          stage = "out";
          clock = 0;
          call = "OUT!";
          sfx("bad");
          const result = score;
          const faced = balls + 1;
          timer = window.setTimeout(() => setEnd({ outcome: finish("cricket-smash", result), balls: faced }), 1500);
        }
      } else if (stage === "hit") {
        const start = ballAt(1);
        const power = runs === 6 ? 1.15 : runs === 4 ? 0.95 : 0.5;
        ball = {
          x: start.x + clock * width * power,
          y: runs === 6 ? start.y - clock * height * 1.15 + clock * clock * height * 0.35
            : Math.min(start.y - Math.sin(Math.min(clock * 2.6, Math.PI)) * 40 * (runs / 2), ground - 6),
        };
        if (clock > 1.25) nextBall();
      }
      if (stage === "ball" && !sound && clock / flight > bounce) sound = true;

      // The ground
      paint.fillStyle = "#8fd3ff";
      paint.fillRect(0, 0, width, height);
      paint.fillStyle = "#6a5a9e";
      paint.fillRect(0, height * 0.2 - 14, width, 17 * 4 + 14);
      crowd.forEach(({ x, y, colour, beat }) => {
        const jump = joy > 0.3 ? Math.abs(Math.sin(time * 9 + beat)) * 8 * joy : Math.sin(time * 2 + beat);
        disc(x, y - jump, 6.5, colour, 0);
      });
      paint.fillStyle = "#fffaf0";
      paint.fillRect(0, height * 0.2 + 60, width, 16);
      paint.fillStyle = TOON.ink;
      paint.fillRect(0, height * 0.2 + 57, width, 4);
      paint.fillRect(0, height * 0.2 + 75, width, 4);
      paint.fillStyle = "#7fd06b";
      paint.fillRect(0, height * 0.2 + 79, width, height);
      paint.fillStyle = "#6fbf5d";
      for (let x = 0; x < width; x += 90) paint.fillRect(x, height * 0.2 + 79, 45, height);
      paint.fillStyle = "#e8c98f";
      paint.beginPath();
      paint.roundRect(12, ground - 8, width - 24, 34, 12);
      paint.fill();
      paint.strokeStyle = TOON.ink;
      paint.lineWidth = 3.5;
      paint.stroke();

      paint.lineCap = "round";
      paint.lineJoin = "round";

      // Stumps
      const down = stage === "out" ? Math.min(clock * 4, 1) : 0;
      for (const at of [-1, 0, 1]) {
        paint.save();
        paint.translate(batter.x - 30 * size + at * 8 * size, ground + 4);
        paint.rotate(-down * (0.5 + at * 0.35));
        limb([0, 0, 0, -44 * size], "#f2c27b", 3);
        paint.restore();
      }

      // Bowler
      paint.save();
      const running = stage === "runup" ? Math.min(clock / RUN_UP, 1) : 1;
      paint.translate(bowlerX + (1 - running) * 46, ground);
      paint.scale(size, size);
      const stride = stage === "runup" ? Math.sin(time * 17) * 11 : 7;
      limb([0, -34, -stride, 0], "#fffaf0", 6);
      limb([0, -34, stride, 0], "#fffaf0", 6);
      limb([0, -38, 0, -60], "#4c7dff", 15);
      const arm = stage === "runup" ? running * Math.PI * 1.9 - 1.2 : 3.6 + Math.min(clock * 5, 1);
      limb([0, -58, Math.sin(arm) * 24, -58 - Math.cos(arm) * 24], "#d99a6c", 5);
      face(0, -80, -1, "#4c7dff", stage === "hit" && runs >= 4);
      paint.restore();
      if (stage === "runup") {
        const armX = Math.sin(arm) * 24 * size;
        ball = { x: bowlerX + (1 - running) * 46 + armX, y: ground - (58 + Math.cos(arm) * 24) * size };
      }

      // Batter
      paint.save();
      paint.translate(batter.x, ground);
      paint.scale(size, size);
      limb([0, -34, -9, 0], "#fffaf0", 9);
      limb([0, -34, 11, 0], "#fffaf0", 9);
      limb([0, -38, 0, -60], TOON.red, 17);
      const since = stage === "hit" ? clock : swungAt !== null && stage === "ball" ? clock - swungAt : 0;
      const swung = stage === "hit" || (swungAt !== null && stage !== "runup");
      const turn = swung ? Math.min(since / 0.12, 1) : 0;
      const angle = 0.95 - turn * 2.5 + (swung ? 0 : Math.sin(time * 7) * 0.08); // tapping the bat while waiting
      paint.save();
      paint.translate(10, -48);
      paint.rotate(angle);
      limb([0, 0, 0, 14], "#4c7dff", 5);
      paint.beginPath();
      paint.roundRect(-6.5, 14, 13, 40, 5);
      paint.fillStyle = "#f2c27b";
      paint.fill();
      paint.strokeStyle = TOON.ink;
      paint.lineWidth = 3;
      paint.stroke();
      paint.restore();
      limb([0, -57, 11, -46], "#d99a6c", 5);
      face(0, -80, 1, TOON.red, stage === "out");
      paint.restore();

      if (ball && ball.x > -20) disc(ball.x, ball.y, 7.5 * Math.max(size, 0.85), "#d42f45");

      // Words
      const write = (text: string, x: number, y: number, big: number, colour = "#fffaf0") => {
        paint.font = `800 ${big}px ${toonFont()}`;
        paint.textAlign = "center";
        paint.strokeStyle = TOON.ink;
        paint.lineWidth = big / 5;
        paint.strokeText(text, x, y);
        paint.fillStyle = colour;
        paint.fillText(text, x, y);
      };
      write(String(score), width / 2, Math.min(height * 0.13, 50), Math.min(height * 0.12, 44));
      if ((stage === "hit" || stage === "out") && clock < 1.2) {
        const pop = 1 + Math.max(0.25 - clock, 0) * 2;
        write(call, width / 2, height * 0.56, Math.min(58, width / 7) * pop, stage === "out" ? "#ff8f95" : runs >= 4 ? "#ffe14d" : "#fffaf0");
      } else if (balls === 0 && stage !== "out") {
        write("Tap as it reaches the bat", width / 2, height * 0.56, Math.min(24, width / 16));
      }
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (isOnControl(event) || !["Space", "Enter"].includes(event.code)) return;
      event.preventDefault();
      if (!event.repeat) swing();
    };
    window.addEventListener("keydown", onKeyDown);
    canvas.addEventListener("pointerdown", swing);
    const stop = loop(step);
    return () => {
      stop();
      window.clearTimeout(timer);
      window.removeEventListener("keydown", onKeyDown);
      canvas.removeEventListener("pointerdown", swing);
    };
  }, [run]);

  function begin() {
    setEnd(null);
    setRun(run + 1);
  }

  if (run === 0) return <Start slug="cricket-smash" onStart={begin}>Go out to bat</Start>;
  if (end) {
    const { outcome, balls } = end;
    return (
      <Result slug="cricket-smash" outcome={outcome} onAgain={begin}>
        <p>
          {outcome.score} off {balls} {balls === 1 ? "ball" : "balls"}. {outcome.score === 0 ? "Quack. That's a duck." : outcome.score < 18 ? "The crowd is being polite about it." : outcome.score < 50 ? "A tidy little innings." : "They'll be talking about this one."}
        </p>
      </Result>
    );
  }
  return <canvas ref={canvasRef} className="play-canvas" aria-label="Cricket game. Press space or tap to swing as the ball reaches the bat." />;
}
