"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Maximize2, Minimize2, X } from "lucide-react";
import { NAVIGATION_START } from "@/components/navigation-progress";
import { snowBurst } from "@/components/easter-eggs";
import { useResize } from "./use-resize";
import Snake from "./snake";
import { TAKES_ARGS, complete } from "./complete";
import { Welcome, execute, type Context, type Entry, type Session } from "./commands";
import "./terminal.css";

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || "";
const MATRIX_MS = 5000;

type Line = { id: number; node: ReactNode };

function BotFace() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
      <path d="M12 3v4" />
      <rect x="4" y="7" width="16" height="13" rx="4" />
      <g className="bot-eyes" fill="currentColor" stroke="none">
        <circle cx="9" cy="13.5" r="1.4" />
        <circle cx="15" cy="13.5" r="1.4" />
      </g>
    </svg>
  );
}

function MatrixRain({ onDone }: { onDone: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const paint = canvas?.getContext("2d");
    if (!canvas || !paint) return;

    canvas.width = canvas.clientWidth;
    canvas.height = canvas.clientHeight;
    const drops = Array.from({ length: Math.ceil(canvas.width / 14) }, () => Math.random() * -40);

    const frame = window.setInterval(() => {
      paint.globalCompositeOperation = "destination-out";
      paint.fillStyle = "rgba(0, 0, 0, 0.18)";
      paint.fillRect(0, 0, canvas.width, canvas.height);
      paint.globalCompositeOperation = "source-over";
      paint.fillStyle = getComputedStyle(canvas).color;
      paint.font = "14px monospace";
      drops.forEach((drop, i) => {
        paint.fillText(String.fromCharCode(0x30a0 + Math.random() * 96), i * 14, drop * 14);
        drops[i] = drop * 14 > canvas.height && Math.random() > 0.95 ? 0 : drop + 1;
      });
    }, 50);
    const stop = window.setTimeout(onDone, MATRIX_MS);

    return () => {
      window.clearInterval(frame);
      window.clearTimeout(stop);
    };
  }, [onDone]);

  return <canvas ref={canvasRef} className="term-matrix" onClick={onDone} aria-hidden="true" />;
}

export default function TerminalBot() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [big, setBig] = useState(false);
  const [rain, setRain] = useState(false);
  const [lines, setLines] = useState<Line[]>([]);
  const [value, setValue] = useState("");
  const [hints, setHints] = useState({ ghost: "", options: [] as string[] });
  // Set while Tab is stepping through options; `at` is the highlighted one.
  const [menu, setMenu] = useState<{ base: string; options: string[]; at: number } | null>(null);
  const [snake, setSnake] = useState(false);
  const index = useRef<Entry[]>([]);
  const { style, handles, reset } = useResize();

  const session = useRef<Session>({ outage: null, typing: null, hits: [], history: [] });
  const entries = useRef<Promise<Entry[]> | null>(null);
  const cursor = useRef(0);
  const nextId = useRef(0);
  const booted = useRef(false);
  const botRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const screenRef = useRef<HTMLDivElement>(null);

  const stopRain = useCallback(() => setRain(false), []);

  const endSnake = useCallback((score: number) => {
    setSnake(false);
    const id = nextId.current++;
    setLines((current) => [...current, { id, node: `snake: scored ${score}` }]);
    inputRef.current?.focus();
  }, []);

  function print(node: ReactNode) {
    const id = nextId.current++;
    setLines((current) => [...current.slice(-200), { id, node }]);
  }

  function loadEntries() {
    entries.current ??= fetch(`${BASE_PATH}/search.json`)
      .then((response) => (response.ok ? (response.json() as Promise<Entry[]>) : Promise.reject()))
      .catch((error) => {
        entries.current = null;
        throw error;
      });
    return entries.current;
  }

  function close() {
    setOpen(false);
    setRain(false);
    setSnake(false);
    botRef.current?.focus();
  }

  function run(command: string) {
    let trimmed = command.trim();
    if (trimmed === "!!") trimmed = session.current.history.at(-1) ?? "";
    print(<><span className="term-prompt">visitor@pv:~$</span> {trimmed}</>);
    if (trimmed) session.current.history.push(trimmed);
    cursor.current = session.current.history.length;

    const context: Context = {
      session: session.current,
      entries: loadEntries,
      print,
      clear: () => setLines([]),
      close,
      navigate: (url) => {
        const trim = (path: string) => path.replace(/\/+$/, "");
        // Same page: the path never changes, so the bar would never finish.
        if (trim(`${BASE_PATH}${url}`) !== trim(window.location.pathname)) {
          window.dispatchEvent(new Event(NAVIGATION_START));
        }
        router.push(url);
        // On phones the terminal covers the page, so get out of the way.
        if (window.matchMedia("(max-width: 600px)").matches) close();
      },
      run,
      matrix: () => setRain(true),
      snow: snowBurst,
      snake: () => setSnake(true),
    };

    execute(trimmed, context).catch(() => print(<span className="term-bad">Could not load the site index. Try again.</span>));
    inputRef.current?.focus();
  }

  function toggle() {
    if (open) return close();
    setOpen(true);
    // Loaded up front so post names can be autocompleted.
    loadEntries().then((list) => { index.current = list; }, () => {});
    if (!booted.current) {
      booted.current = true;
      print(<Welcome run={run} />);
    }
  }

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  useEffect(() => {
    const screen = screenRef.current;
    if (screen) screen.scrollTop = screen.scrollHeight;
  }, [lines, open, style, menu]);

  // The bot's eyes follow the pointer.
  useEffect(() => {
    function onPointerMove(event: PointerEvent) {
      const bot = botRef.current;
      if (!bot) return;
      const box = bot.getBoundingClientRect();
      const x = event.clientX - (box.left + box.width / 2);
      const y = event.clientY - (box.top + box.height / 2);
      const reach = Math.hypot(x, y) || 1;
      bot.style.setProperty("--eye-x", `${(x / reach) * 2.2}px`);
      bot.style.setProperty("--eye-y", `${(y / reach) * 2.2}px`);
    }
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    return () => window.removeEventListener("pointermove", onPointerMove);
  }, []);

  // The ` key opens the terminal from anywhere.
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      if (event.code !== "Backquote" || event.ctrlKey || event.metaKey || event.altKey) return;
      if (target && (target.isContentEditable || ["INPUT", "TEXTAREA"].includes(target.tagName))) return;
      event.preventDefault();
      toggle();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  });

  function type(next: string) {
    const { history, outage, typing } = session.current;
    setValue(next);
    setMenu(null);
    setHints(typing ? { ghost: "", options: [] } : complete(next, index.current, history, outage !== null));
  }

  /** Put option `at` on the line and keep the menu open around it. */
  function pick(base: string, options: string[], at: number) {
    setValue(options[at]);
    setHints({ ghost: "", options: [] });
    setMenu({ base, options, at });
  }

  /** Like a shell: one match completes, several are cycled with Tab / Shift+Tab. */
  function tab(step: number) {
    if (menu) {
      const { base, options, at } = menu;
      return pick(base, options, (at + step + options.length) % options.length);
    }
    const { options } = hints;
    if (options.length === 1) {
      const [only] = options;
      type(TAKES_ARGS.includes(only) ? `${only} ` : only);
    } else if (options.length) {
      pick(value, options, step > 0 ? 0 : options.length - 1);
    }
  }

  function onInputKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    const { history } = session.current;

    if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      event.preventDefault();
      const step = event.key === "ArrowUp" ? -1 : 1;
      cursor.current = Math.min(Math.max(cursor.current + step, 0), history.length);
      setValue(history[cursor.current] ?? "");
      setMenu(null);
      setHints({ ghost: "", options: [] });
    } else if (event.key === "Tab" && (menu || hints.options.length)) {
      // With nothing to complete, Tab keeps moving focus as usual.
      event.preventDefault();
      tab(event.shiftKey ? -1 : 1);
    } else if (event.key === "Escape" && menu) {
      // Back out of the menu without closing the window.
      event.stopPropagation();
      type(menu.base);
    } else if (event.key === "ArrowRight" && hints.ghost && event.currentTarget.selectionStart === value.length) {
      event.preventDefault();
      type(hints.ghost);
    } else if (event.key === "l" && event.ctrlKey) {
      event.preventDefault();
      setLines([]);
    }
  }

  return (
    <div className="term-root">
      {open && (
        <div
          className={big ? "term-window is-big" : "term-window"}
          style={big ? undefined : style}
          role="dialog"
          aria-label="Site terminal"
          onKeyDown={(event) => {
            if (event.key === "Escape") close();
          }}
        >
          {!big && handles}
          <div className="term-bar" onDoubleClick={reset}>
            <span className="term-title" />
            <button type="button" aria-label={big ? "Shrink terminal" : "Enlarge terminal"} onClick={() => setBig(!big)}>
              {big ? <Minimize2 size={14} aria-hidden="true" /> : <Maximize2 size={14} aria-hidden="true" />}
            </button>
            <button type="button" aria-label="Close terminal" onClick={close}>
              <X size={15} aria-hidden="true" />
            </button>
          </div>

          <div className="term-body">
            <div
              ref={screenRef}
              className="term-screen"
              onClick={() => {
                if (!window.getSelection()?.toString()) inputRef.current?.focus({ preventScroll: true });
              }}
            >
              <div role="log" aria-live="polite">
                {lines.map((line) => (
                  <div key={line.id} className="term-line">{line.node}</div>
                ))}
              </div>
              <form
                className="term-input"
                onSubmit={(event) => {
                  event.preventDefault();
                  run(value);
                  type("");
                }}
              >
                <span className="term-prompt" aria-hidden="true">visitor@pv:~$</span>
                <span className="term-field">
                {hints.ghost && (
                  <span className="term-ghost">
                    <span aria-hidden="true">{value}</span>
                    <span aria-hidden="true">{hints.ghost.slice(value.length)}</span>
                  </span>
                )}
                <input
                  ref={inputRef}
                  value={value}
                  onChange={(event) => type(event.target.value)}
                  onKeyDown={onInputKeyDown}
                  aria-label="Terminal command"
                  autoComplete="off"
                  autoCapitalize="off"
                  spellCheck={false}
                  enterKeyHint="send"
                />
                </span>
                {/* phones have no Tab key */}
                {(menu || hints.options.length > 0) && (
                  <button type="button" className="term-tab" onClick={() => { tab(1); inputRef.current?.focus(); }}>tab</button>
                )}
              </form>
              {menu && (
                <div className="term-menu" role="listbox" aria-label="Completions">
                  {menu.options.map((option, at) => (
                    <button
                      key={option}
                      type="button"
                      role="option"
                      aria-selected={at === menu.at}
                      tabIndex={-1}
                      onClick={() => { pick(menu.base, menu.options, at); inputRef.current?.focus(); }}
                    >
                      {option.slice(option.indexOf(" ") + 1)}
                    </button>
                  ))}
                </div>
              )}
            </div>
            {rain && <MatrixRain onDone={stopRain} />}
            {snake && <Snake onDone={endSnake} />}
          </div>
        </div>
      )}

      <button
        ref={botRef}
        type="button"
        className={open ? "term-bot is-open" : "term-bot"}
        aria-expanded={open}
        aria-label={open ? "Close terminal" : "Open terminal"}
        title="Terminal (`)"
        onClick={toggle}
      >
        <BotFace />
      </button>
    </div>
  );
}
