"use client";

import { useEffect, useRef, useState } from "react";
import { finish, Intro, isOnControl, isTyping, Result, type Outcome } from "../shared";
import { sfx, startEngine } from "../sound";
import { fit, loop, toonFont, TOON } from "./canvas";
import { besides, BOOSTS, BOOST_LENGTH, BOOST_WIDTH, FINISH, PIECE, PIECES, START } from "./circuit";
import { carSprites, carSvg, chooseCar, TEAMS, useCar } from "./teams";

const ROAD = 2200; // half the road's width, in track units
const CAR = 600;
const EYE = 1000; // how high the camera is
const DEPTH = 0.84;
const AHEAD = 1025; // how far the car is in front of the camera
const TOP = PIECE * 60; // units a second
const VIEW = 170; // pieces drawn
const RIVALS = TEAMS.length * 2 - 1;
const ORDINAL = ["", "st", "nd", "rd"];

type Rival = { sprite: number; gap: number; pace: number; dash: number; lane: number; sway: number; z: number; x: number; speed: number; passed: boolean };

const place = (position: number) => `${position}${position > 3 && position < 21 ? "th" : ORDINAL[position % 10] ?? "th"}`;

export default function GrandPrix() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [run, setRun] = useState(0);
  const [end, setEnd] = useState<{ outcome: Outcome; position: number } | null>(null);
  const car = useCar();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || run === 0) return;
    const { paint, width, height } = fit(canvas);
    const wide = Math.min(width, height * 1.35) / 2;
    const horizon = height * 0.42;
    const tall = height * 0.58;
    const cars = carSprites();
    const engine = startEngine("sawtooth", 0.05, 1300);
    const lightsOut = 3.6 + Math.random() * 1.4;

    // Everyone else. The front runners dash off at the start and are only
    // caught near the end, so there is somebody to pass all the way round.
    const seats = TEAMS.flatMap((_, index) => [index, index]);
    seats.splice(seats.indexOf(car), 1); // one of them is yours
    seats.sort(() => Math.random() - 0.5);
    const rivals: Rival[] = Array.from({ length: RIVALS }, (_, index) => {
      const rank = (index + 1) / RIVALS;
      const gap = (index + 1) * 620;
      const pace = 0.72 + 0.15 * rank;
      const met = 2.5 + 38 * rank; // seconds until a good driver catches this one
      const lane = index % 2 ? 0.42 : -0.42;
      return {
        sprite: seats[index], gap, pace, dash: Math.max(((0.94 - pace) * met * TOP - gap) / TOP, 0), lane, sway: Math.random() * 6,
        z: START * PIECE + AHEAD + gap, x: lane, speed: 0, passed: false,
      };
    });

    const held = new Map<string | number, number>(); // keys and fingers, and which way each steers
    let clock = 0;
    let lit = 0;
    let race = -1; // seconds since you set off
    let wait = 0; // seconds between the lights and you
    let jumped = false;
    let position = START * PIECE;
    let speed = 0;
    let x = 0.42;
    let turn = 0;
    let boost = 0;
    let shaken = 0;
    let backdrop = 0;
    let over: { time: number; place: number; at: number } | null = null;
    let shout = { text: "", life: 0 };
    let timer = 0;

    const say = (text: string) => { shout = { text, life: 1.3 }; };
    const launch = () => {
      if (race >= 0) return;
      if (clock < lightsOut) {
        if (lit > 0 && !jumped) {
          jumped = true;
          say("Too early!");
          sfx("bad");
        }
        return;
      }
      wait = clock - lightsOut;
      race = 0;
      if (!jumped && wait < 0.4) {
        boost = 1.5;
        say("Perfect start!");
      }
      sfx("move");
    };

    const shape = (points: number[], fill: string, outline = 0) => {
      paint.beginPath();
      paint.moveTo(points[0], points[1]);
      for (let i = 2; i < points.length; i += 2) paint.lineTo(points[i], points[i + 1]);
      paint.closePath();
      paint.fillStyle = fill;
      paint.fill();
      if (outline) {
        paint.strokeStyle = TOON.ink;
        paint.lineWidth = outline;
        paint.stroke();
      }
    };
    /** One band across the road: from (x, half width w, y) up to the next. */
    const band = (x1: number, w1: number, y1: number, x2: number, w2: number, y2: number, fill: string) =>
      shape([x1 - w1, y1, x1 + w1, y1, x2 + w2, y2, x2 - w2, y2], fill);
    const box = (bx: number, by: number, bw: number, bh: number, fill: string, thick: number) => {
      paint.fillStyle = fill;
      paint.fillRect(bx, by, bw, bh);
      paint.strokeStyle = TOON.ink;
      paint.lineWidth = thick;
      paint.strokeRect(bx, by, bw, bh);
    };
    const write = (text: string, tx: number, ty: number, size: number, align: CanvasTextAlign = "center", fill = "#fffaf0") => {
      paint.font = `800 ${size}px ${toonFont()}`;
      paint.textAlign = align;
      paint.lineJoin = "round";
      paint.strokeStyle = TOON.ink;
      paint.lineWidth = size / 5;
      paint.strokeText(text, tx, ty);
      paint.fillStyle = fill;
      paint.fillText(text, tx, ty);
    };
    const drawCar = (sprite: number, cx: number, ground: number, size: number, angle = 0, open = false) => {
      paint.save();
      paint.translate(cx, ground);
      paint.fillStyle = "rgba(29, 26, 38, 0.28)";
      paint.beginPath();
      paint.ellipse(0, -size * 0.01, size * 0.52, size * 0.06, 0, 0, Math.PI * 2);
      paint.fill();
      paint.rotate(angle);
      if (open) { // speed flames
        for (const side of [-1, 1]) {
          const flick = 0.1 + Math.random() * 0.12;
          shape([side * size * 0.07, -size * 0.1, side * size * 0.19, -size * 0.1, side * size * 0.13, size * flick], "#ffb02e", 2.5);
        }
      }
      paint.drawImage(cars[sprite], -size / 2, -size * 0.65, size, size * 0.65);
      paint.restore();
    };

    const drawBeside = (piece: number, cx: number, ground: number, scale: number, half: number) => {
      const thing = besides(piece);
      if (!thing) return;
      const unit = scale * wide; // pixels per track unit
      const thick = Math.max(Math.min(unit * 45, 4), 0.6);
      const at = cx + thing.side * half * (thing.kind === "stand" ? 1.95 : 1.5);
      if (at < -unit * 2500 || at > width + unit * 2500) return;
      if (thing.kind === "tree") {
        box(at - unit * 70, ground - unit * 500, unit * 140, unit * 500, "#a8734a", thick);
        paint.beginPath();
        paint.arc(at, ground - unit * 950, unit * 560, 0, Math.PI * 2);
        paint.fillStyle = TOON.green;
        paint.fill();
        paint.stroke();
      } else if (thing.kind === "board") {
        const w = unit * 1500;
        box(at - w * 0.4, ground - unit * 500, unit * 90, unit * 500, "#9a97ad", thick);
        box(at + w * 0.34, ground - unit * 500, unit * 90, unit * 500, "#9a97ad", thick);
        box(at - w / 2, ground - unit * 1150, w, unit * 680, TOON.yellow, thick);
        if (unit * 300 > 5) {
          paint.font = `800 ${unit * 310}px ${toonFont()}`;
          paint.textAlign = "center";
          paint.fillStyle = TOON.ink;
          paint.fillText(thing.text!, at, ground - unit * 710);
        }
      } else {
        const w = unit * 2100;
        box(at - w / 2, ground - unit * 1350, w, unit * 1350, "#6a5a9e", thick);
        for (let i = 0; i < 18; i += 1) {
          const row = Math.floor(i / 6);
          const hop = Math.abs(Math.sin(clock * 6 + i * 2 + piece)) * unit * 90;
          paint.beginPath();
          paint.arc(at - w * 0.42 + (i % 6) * w * 0.168, ground - unit * (1130 - row * 370) - hop, unit * 125, 0, Math.PI * 2);
          paint.fillStyle = ["#ff8fa3", "#ffd23f", "#8fd3ff", "#fffaf0"][(i * 7 + piece) % 4];
          paint.fill();
        }
      }
    };

    const step = (seconds: number) => {
      clock += seconds;
      shout.life = Math.max(shout.life - seconds, 0);
      shaken = Math.max(shaken - seconds, 0);

      // Five lights on, one by one. Then they all go out.
      const due = clock >= lightsOut ? 0 : Math.min(Math.floor((clock - 0.3) / 0.6), 5);
      if (due > lit) sfx("tick");
      if (due === 0 && lit > 0) sfx("good");
      lit = Math.max(due, 0);
      if (race < 0 && clock > lightsOut + (jumped ? 1.2 : 0.8)) launch(); // nobody is left on the grid

      const racing = race >= 0;
      if (racing) race += seconds;
      const mine = position + AHEAD;
      const piece = Math.min(Math.floor(mine / PIECE), PIECES.length - VIEW - 2);
      const push = [...held.values()].reduce((sum, side) => sum + side, 0);
      turn += ((over ? 0 : Math.sign(push)) - turn) * Math.min(seconds * 9, 1);

      if (racing) {
        const grass = Math.abs(x) > 1.06;
        if (!grass && BOOSTS.some(([from, across]) => piece >= from && piece < from + BOOST_LENGTH && Math.abs(x - across) < BOOST_WIDTH + 0.06) && boost < 1) {
          boost = 1.7;
          say("DRS!");
          sfx("good");
        }
        boost = Math.max(boost - seconds, 0);
        const most = TOP * (over ? 0.55 : grass ? 0.42 : boost > 0 ? 1.16 : 1);
        speed += (most - speed) * Math.min(seconds * (speed > most ? 2 : boost > 0 ? 1.1 : 0.75), 1);
        const pace = speed / TOP;
        x += seconds * 2 * pace * turn;
        x -= seconds * 0.32 * pace * pace * PIECES[piece].curve * (over ? 0.2 : 1);
        x = Math.max(-1.7, Math.min(1.7, x));
        position += speed * seconds;
        backdrop += PIECES[piece].curve * pace * seconds * 26;
        engine.set(70 + ((pace * 5.4) % 1) * 75 + pace * 95); // up through the gears
      } else {
        engine.set(75 + Math.abs(Math.sin(clock * 5)) * 35);
      }

      // The others
      const sinceLights = Math.max(clock - lightsOut, 0);
      for (const rival of rivals) {
        const warm = Math.max(sinceLights - (1 - Math.exp(-0.75 * sinceLights)) / 0.75, 0); // getting up to speed takes them time too
        const z = START * PIECE + AHEAD + rival.gap + TOP * (rival.pace * warm + rival.dash * (1 - Math.exp(-warm / 7)));
        rival.speed = seconds > 0 ? (z - rival.z) / seconds : rival.speed;
        rival.z = z;
        rival.x = rival.lane + Math.sin(sinceLights * 0.5 + rival.sway) * Math.min(sinceLights * 0.06, 0.24);
        const gap = rival.z - (position + AHEAD);
        const beside = rival.x - x;
        if (racing && !over && Math.abs(beside) < 0.25) {
          if (gap > 0 && gap < 260 && speed > rival.speed) {
            speed = Math.max(rival.speed * 0.55, TOP * 0.2);
            position = rival.z - AHEAD - 262;
            boost = 0;
            if (shaken === 0) {
              say(["Sorry!", "Oops!", "No grip!"][rival.sprite % 3]);
              sfx("bad");
            }
            shaken = 0.5;
          } else if (gap <= 0 && gap > -240) x -= Math.sign(beside || 1) * seconds * 1.4;
        }
        if (gap < 0 && !rival.passed) {
          rival.passed = true;
          if (!over) sfx("pop");
        } else if (gap > 500) rival.passed = false;
      }
      const ranking = 1 + rivals.filter((rival) => rival.z > position + AHEAD).length;

      if (!over && position + AHEAD >= FINISH * PIECE) {
        const time = race + wait;
        over = { time, place: ranking, at: clock };
        sfx("cheer");
        timer = window.setTimeout(() => setEnd({ outcome: finish("grand-prix", Math.round(time * 1000)), position: ranking }), 1900);
      }

      // ---- drawing: sky, then the road from near to far, then everything on it from far to near
      paint.fillStyle = "#8fd3ff";
      paint.fillRect(0, 0, width, height);
      paint.fillStyle = "#b8e4a0";
      paint.beginPath();
      paint.moveTo(-8, height);
      for (let px = -8; px <= width + 20; px += 12) {
        const far = (px + backdrop) / 130;
        paint.lineTo(px, horizon - height * 0.055 - Math.sin(far) * height * 0.03 - Math.sin(far * 2.3 + 1) * height * 0.018);
      }
      paint.lineTo(width + 20, height);
      paint.fill();
      paint.strokeStyle = TOON.ink;
      paint.lineWidth = 3;
      paint.stroke();

      const base = Math.min(Math.floor(position / PIECE), PIECES.length - VIEW - 2);
      const rest = position / PIECE - base;
      const under = PIECES[piece];
      const camera = under.y + (PIECES[piece + 1].y - under.y) * ((mine / PIECE) % 1) + EYE;
      const sideways = x * ROAD * 0.86;
      let bend = 0;
      let drift = -PIECES[base].curve * rest;
      let top = height;
      const seen: { x: number; y: number; scale: number; clip: number }[] = [];
      for (let i = 0; i < VIEW; i += 1) {
        const away = Math.max((i - rest) * PIECE, 1);
        const scale = DEPTH / Math.max(away, 90);
        seen.push({
          x: width / 2 + scale * (bend - sideways) * wide,
          y: Math.round(horizon - scale * (PIECES[base + i].y - camera) * tall), // whole pixels, so no seams show
          scale,
          clip: top,
        });
        bend += drift;
        drift += PIECES[base + i].curve;
        if (i === 0) continue;
        const near = seen[i - 1];
        const far = seen[i];
        if (far.y >= top) continue; // hidden behind a hill
        const n = base + i - 1;
        const dark = Math.floor(n / 4) % 2 === 0;
        const y1 = Math.min(near.y, top);
        const y2 = far.y;
        paint.fillStyle = dark ? "#8ed672" : "#a5e887";
        paint.fillRect(0, y2, width, y1 - y2);
        const w1 = near.scale * ROAD * wide;
        const w2 = far.scale * ROAD * wide;
        band(near.x, w1 * 1.12, y1, far.x, w2 * 1.12, y2, dark ? "#ff5a5f" : "#fffaf0"); // kerbs
        band(near.x, w1, y1, far.x, w2, y2, dark ? "#6d6a80" : "#747189");
        if (dark) {
          band(near.x - w1 / 3, w1 * 0.012, y1, far.x - w2 / 3, w2 * 0.012, y2, "#fffaf0");
          band(near.x + w1 / 3, w1 * 0.012, y1, far.x + w2 / 3, w2 * 0.012, y2, "#fffaf0");
        }
        for (const [from, across] of BOOSTS) {
          if (n >= from && n < from + BOOST_LENGTH) {
            band(near.x + across * w1, w1 * BOOST_WIDTH, y1, far.x + across * w2, w2 * BOOST_WIDTH, y2, Math.floor(n / 2) % 2 ? "#5cf08a" : "#d2ffdc");
          }
        }
        if ((n >= FINISH && n < FINISH + 4) || n === START + 6) {
          for (let square = 0; square < 12; square += 1) {
            const at = -1 + (square + 0.5) / 6;
            band(near.x + at * w1, w1 / 12, y1, far.x + at * w2, w2 / 12, y2, (square + n) % 2 ? TOON.ink : "#fffaf0");
          }
        }
        top = y2;
      }

      const queue = rivals.map((rival) => ({ rival, i: rival.z / PIECE - base })).filter(({ i }) => i > 2.2 && i < VIEW - 2).sort((a, b) => b.i - a.i);
      let next = 0;
      const home = mine / PIECE - base;
      const homeIndex = Math.floor(home);
      for (let i = VIEW - 2; i > 0; i -= 1) {
        const spot = seen[i];
        const ground = spot.y;
        paint.save();
        paint.beginPath();
        paint.rect(0, 0, width, spot.clip + 1);
        paint.clip();
        drawBeside(base + i, spot.x, ground, spot.scale, spot.scale * ROAD * wide);
        while (next < queue.length && Math.floor(queue[next].i) >= i) {
          const { rival, i: exact } = queue[next];
          const a = seen[Math.floor(exact)];
          const b = seen[Math.floor(exact) + 1];
          const part = exact % 1;
          const scale = DEPTH / ((exact - rest) * PIECE);
          const cx = a.x + (b.x - a.x) * part;
          drawCar(rival.sprite, cx + rival.x * scale * ROAD * wide, a.y + (b.y - a.y) * part, scale * CAR * wide);
          next += 1;
        }
        paint.restore();
        if (i === homeIndex) {
          const scale = DEPTH / AHEAD;
          const cx = seen[i].x + (seen[i + 1].x - seen[i].x) * (home % 1);
          const bumpy = racing && Math.abs(x) > 1 ? Math.sin(clock * 60) * 3 : shaken ? Math.sin(clock * 50) * 6 : Math.sin(clock * 40) * 0.7;
          drawCar(car, cx + x * scale * ROAD * wide, horizon + scale * EYE * tall + bumpy, scale * CAR * wide, turn * 0.07 + (shaken ? Math.sin(clock * 30) * 0.12 : 0), boost > 0);
        }
      }

      if (boost > 0) { // wind
        paint.strokeStyle = "rgba(255, 250, 240, 0.75)";
        paint.lineWidth = 3;
        for (let i = 0; i < 14; i += 1) {
          const angle = (i / 14) * Math.PI * 2 + clock;
          const from = Math.max(width, height) * (0.38 + ((clock * 2.3 + i * 0.37) % 1) * 0.3);
          paint.beginPath();
          paint.moveTo(width / 2 + Math.cos(angle) * from, horizon + Math.sin(angle) * from);
          paint.lineTo(width / 2 + Math.cos(angle) * from * 1.18, horizon + Math.sin(angle) * from * 1.18);
          paint.stroke();
        }
      }

      // ---- the numbers
      const big = Math.min(width / 11, height / 9, 42);
      write(`P${over ? over.place : ranking}`, 18, 14 + big, big, "left", "#ffe14d");
      write((over ? over.time : racing ? race + wait : sinceLights).toFixed(1), width - 18, 14 + big, big, "right");
      write(`${Math.round((speed / TOP) * 312)} km/h`, width - 18, 20 + big * 1.65, big * 0.5, "right");
      const way = Math.min(Math.max((position + AHEAD - START * PIECE) / ((FINISH - START) * PIECE), 0), 1);
      const barWidth = Math.min(width * 0.32, 260);
      box(width / 2 - barWidth / 2, 22, barWidth, 12, "#fffaf0", 3);
      box(width / 2 - barWidth / 2, 22, barWidth * way, 12, TEAMS[car].body, 3);

      if (!racing || race < 0.5) {
        const r = Math.min(width / 17, height / 15, 24);
        const cy = height * 0.24;
        paint.beginPath();
        paint.roundRect(width / 2 - r * 6.6, cy - r * 1.4, r * 13.2, r * 2.8, r * 0.8);
        paint.fillStyle = "#4a4661";
        paint.fill();
        paint.strokeStyle = TOON.ink;
        paint.lineWidth = 4;
        paint.stroke();
        for (let i = 0; i < 5; i += 1) {
          paint.beginPath();
          paint.arc(width / 2 + (i - 2) * r * 2.5, cy, r, 0, Math.PI * 2);
          paint.fillStyle = i < lit ? "#ff3b46" : "#2c2938";
          paint.fill();
          paint.stroke();
        }
        if (shout.life === 0) write(clock < lightsOut ? "Tap when they go out" : "GO!", width / 2, cy + r * 3.4, r * (clock < lightsOut ? 1.15 : 2));
      }
      if (over) write(`${place(over.place)}!`, width / 2, height * 0.36, Math.min(width / 5, 90), "center", "#ffe14d");
      else if (shout.life > 0) write(shout.text, width / 2, height * 0.36, Math.min(width / 10, 42), "center", shout.text === "DRS!" ? "#8dffae" : "#fffaf0");
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (isTyping(event) || event.ctrlKey || event.metaKey || event.altKey) return;
      const side = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1 }[event.code];
      if (side) held.set(event.code, side);
      else if (!["Space", "Enter", "ArrowUp"].includes(event.code) || isOnControl(event)) return;
      event.preventDefault();
      if (!event.repeat && (!side || clock >= lightsOut)) launch(); // turning the wheel early is not a jump start
    };
    const onKeyUp = (event: KeyboardEvent) => held.delete(event.code);
    const sideOf = (event: PointerEvent) => {
      const at = canvas.getBoundingClientRect();
      return event.clientX < at.left + at.width / 2 ? -1 : 1;
    };
    const onDown = (event: PointerEvent) => {
      launch();
      canvas.setPointerCapture(event.pointerId);
      held.set(event.pointerId, sideOf(event));
    };
    const onMove = (event: PointerEvent) => {
      if (held.has(event.pointerId)) held.set(event.pointerId, sideOf(event));
    };
    const onUp = (event: PointerEvent) => held.delete(event.pointerId);
    const letGo = () => held.clear();
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", letGo);
    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onUp);
    const stop = loop(step);
    return () => {
      stop();
      engine.stop();
      window.clearTimeout(timer);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", letGo);
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
    };
  }, [run, car]);

  function begin() {
    setEnd(null);
    setRun(run + 1);
  }

  const team = TEAMS[car];
  if (run === 0) {
    return (
      <Intro slug="grand-prix" art={(
        <div className="car-picker" role="group" aria-label="Choose your car">
          <button type="button" className="car-arrow" aria-label="Previous car" onClick={() => chooseCar(car - 1)}>‹</button>
          <div className="car-choice" aria-live="polite">
            <span aria-hidden="true" dangerouslySetInnerHTML={{ __html: carSvg(team) }} />
            <strong>{team.name}</strong>
          </div>
          <button type="button" className="car-arrow" aria-label="Next car" onClick={() => chooseCar(car + 1)}>›</button>
        </div>
      )}>
        <button type="button" className="play-button is-large" onClick={begin}>To the grid</button>
        <p className="car-small-print">Fan-made, not linked to any team. All cars are equally fast.</p>
      </Intro>
    );
  }
  if (end) {
    const { position } = end;
    return (
      <Result slug="grand-prix" outcome={end.outcome} label={team.name} onAgain={begin}>
        <p>
          You finished {place(position)} of {RIVALS + 1} for {team.name}. {position === 1 ? "Cue the anthem and the sticky drinks." : position <= 3 ? "A podium! Mind the champagne." : position <= 10 ? "In the points. The team is pleased." : "The team would like a quiet word."}
        </p>
        <button type="button" className="play-link-button" onClick={() => { setEnd(null); setRun(0); }}>Change car</button>
      </Result>
    );
  }
  return <canvas ref={canvasRef} className="play-canvas" aria-label="Racing game. Tap or press space when the lights go out, then steer with the left and right arrow keys, or hold either side." />;
}
