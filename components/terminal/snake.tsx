import { useEffect, useRef, useState } from "react";

const SMALL_CELL = 16;
const CARTOON_CELL = 26;
const BEST_KEY = "snake-best";

type Point = { x: number; y: number };

const DIRS: Record<string, Point> = {
  ArrowUp: { x: 0, y: -1 }, KeyW: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 }, KeyS: { x: 0, y: 1 },
  ArrowLeft: { x: -1, y: 0 }, KeyA: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 }, KeyD: { x: 1, y: 0 },
};

function readBest() {
  try {
    return Number(window.localStorage.getItem(BEST_KEY)) || 0;
  } catch {
    return 0;
  }
}

function drawCartoon(paint: CanvasRenderingContext2D, snake: Point[], food: Point, dir: Point) {
  const ink = "#1d1a26";
  const middle = (at: number) => at * CARTOON_CELL + CARTOON_CELL / 2;
  const dot = (x: number, y: number, radius: number, colour: string) => {
    paint.fillStyle = colour;
    paint.beginPath();
    paint.arc(x, y, radius, 0, Math.PI * 2);
    paint.fill();
  };
  dot(middle(food.x), middle(food.y) + 2, 11, ink);
  dot(middle(food.x), middle(food.y) + 2, 8, "#ff5a5f");
  paint.fillStyle = ink;
  paint.fillRect(middle(food.x) - 1.5, middle(food.y) - 13, 3, 8);

  paint.lineCap = "round";
  paint.lineJoin = "round";
  for (const [colour, width] of [[ink, 25], ["#3ec46d", 18]] as const) {
    paint.strokeStyle = colour;
    paint.lineWidth = width;
    paint.beginPath();
    snake.forEach((part) => paint.lineTo(middle(part.x), middle(part.y)));
    paint.stroke();
  }
  const head = snake[0];
  for (const side of [-7, 7]) {
    const x = middle(head.x) + dir.x * 3 + dir.y * side;
    const y = middle(head.y) + dir.y * 3 + dir.x * side;
    dot(x, y, 7, ink);
    dot(x, y, 5, "#fff");
    dot(x + dir.x * 1.5, y + dir.y * 1.5, 2.4, ink);
  }
}

/** `cartoon` is the Play page version: brighter, and it leaves the page's other inputs alone. */
export default function Snake({ onDone, onEat, cartoon = false }: {
  onDone: (score: number) => void;
  onEat?: () => void;
  cartoon?: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(readBest);
  const [over, setOver] = useState(false);
  const [round, setRound] = useState(0);
  const scoreRef = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    const paint = canvas?.getContext("2d");
    if (!canvas || !paint) return;
    canvas.focus();
    const CELL = cartoon ? CARTOON_CELL : SMALL_CELL;

    canvas.removeAttribute("style");
    const cols = Math.max(Math.floor(canvas.clientWidth / CELL), 8);
    const rows = Math.max(Math.floor(canvas.clientHeight / CELL), 8);
    const ratio = cartoon ? window.devicePixelRatio || 1 : 1;
    canvas.width = Math.round(cols * CELL * ratio);
    canvas.height = Math.round(rows * CELL * ratio);
    if (cartoon) {
      paint.scale(ratio, ratio);
      // Exactly as big as the board, so the edge you see is the wall.
      canvas.style.cssText = `flex: none; align-self: center; margin: auto; box-sizing: content-box; width: ${cols * CELL}px; height: ${rows * CELL}px`;
    }

    const same = (a: Point, b: Point) => a.x === b.x && a.y === b.y;
    const snake: Point[] = [{ x: 4, y: rows >> 1 }, { x: 3, y: rows >> 1 }];
    let dir: Point = { x: 1, y: 0 };
    let turns: Point[] = [];
    let timer = 0;
    let dead = false;

    function spawn(): Point {
      const free: Point[] = [];
      for (let x = 0; x < cols; x += 1) {
        for (let y = 0; y < rows; y += 1) {
          if (!snake.some((part) => same(part, { x, y }))) free.push({ x, y });
        }
      }
      return free[Math.floor(Math.random() * free.length)];
    }
    let food = spawn();

    function draw() {
      const style = getComputedStyle(canvas!);
      paint!.clearRect(0, 0, canvas!.width, canvas!.height);
      if (cartoon) {
        drawCartoon(paint!, snake, food, dir);
        return;
      }
      paint!.fillStyle = style.color;
      snake.forEach((part) => paint!.fillRect(part.x * CELL + 1, part.y * CELL + 1, CELL - 2, CELL - 2));
      paint!.fillStyle = style.getPropertyValue("--accent");
      paint!.beginPath();
      paint!.arc(food.x * CELL + CELL / 2, food.y * CELL + CELL / 2, CELL / 2 - 3, 0, Math.PI * 2);
      paint!.fill();
    }

    function tick() {
      dir = turns.shift() ?? dir;
      const head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };
      const eats = same(head, food);
      const body = eats ? snake : snake.slice(0, -1);
      if (head.x < 0 || head.y < 0 || head.x >= cols || head.y >= rows || body.some((p) => same(p, head))) {
        dead = true;
        setOver(true);
        if (cartoon) timer = window.setTimeout(() => onDone(scoreRef.current), 900);
        return;
      }
      snake.unshift(head);
      if (eats) {
        scoreRef.current += 1;
        onEat?.();
        setScore(scoreRef.current);
        if (scoreRef.current > readBest()) {
          setBest(scoreRef.current);
          try {
            window.localStorage.setItem(BEST_KEY, String(scoreRef.current));
          } catch {
            // storage unavailable: no high score
          }
        }
        food = spawn();
      } else {
        snake.pop();
      }
      draw();
      timer = window.setTimeout(tick, Math.max(130 - scoreRef.current * 3, 65));
    }

    function turn(next: Point) {
      const from = turns.at(-1) ?? dir;
      if (turns.length < 3 && next.x !== -from.x && next.y !== -from.y) turns = [...turns, next];
    }

    function restart() {
      scoreRef.current = 0;
      setScore(0);
      setOver(false);
      setRound((n) => n + 1);
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.ctrlKey || event.metaKey || event.altKey || event.key === "Tab") return;
      if (cartoon && (event.target as HTMLElement).closest?.("input, textarea, a, button")) return;
      // The game owns the keyboard, so nothing reaches the input or closes the window.
      event.preventDefault();
      event.stopPropagation();
      if (event.key === "Escape" || event.code === "KeyQ") onDone(scoreRef.current);
      else if (event.key === "Enter" && dead && !cartoon) restart();
      else if (DIRS[event.code]) turn(DIRS[event.code]);
    }

    let start: Point | null = null;
    const down = (e: PointerEvent) => {
      if (dead && !cartoon) restart();
      start = { x: e.clientX, y: e.clientY };
    };
    // Turns as soon as the finger has moved far enough, and again if it changes direction.
    const move = (e: PointerEvent) => {
      if (!start) return;
      const dx = e.clientX - start.x;
      const dy = e.clientY - start.y;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 20) return;
      start = { x: e.clientX, y: e.clientY };
      turn(Math.abs(dx) > Math.abs(dy) ? { x: Math.sign(dx), y: 0 } : { x: 0, y: Math.sign(dy) });
    };

    const up = () => { start = null; };

    window.addEventListener("keydown", onKeyDown, true);
    canvas.addEventListener("pointerdown", down);
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerup", up);
    canvas.addEventListener("pointercancel", up);
    draw();
    timer = window.setTimeout(tick, 600);

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("keydown", onKeyDown, true);
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("pointercancel", up);
    };
  }, [round, onDone, onEat, cartoon]);

  return (
    <div className="term-game">
      <div className="term-game-bar">
        <span>score {score} · best {best}</span>
        <button type="button" className="term-link" onClick={() => onDone(score)}>{cartoon ? "finish" : "quit (esc)"}</button>
      </div>
      <canvas ref={canvasRef} tabIndex={-1} aria-label="Snake game. Arrow keys or swipe to steer." />
      {over && <div className="term-game-over">{cartoon ? "Ouch!" : "game over · enter or tap to retry"}</div>}
    </div>
  );
}
