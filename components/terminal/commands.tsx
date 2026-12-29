import type { ReactNode } from "react";
import { didYouMean } from "./complete";
import { outageStep, startOutage, type Outage } from "./outage";

export type Entry = {
  title: string;
  description: string;
  url: string;
  section: string;
  headings: string[];
};

/** State that survives between commands. */
export type Session = {
  outage: Outage | null;
  typing: { text: string; start: number } | null;
  hits: number[];
  history: string[];
};

export type Context = {
  session: Session;
  entries: () => Promise<Entry[]>;
  print: (node: ReactNode) => void;
  clear: () => void;
  close: () => void;
  navigate: (url: string) => void;
  run: (command: string) => void;
  matrix: () => void;
  snow: () => void;
  snake: () => void;
};

const LINKS = [
  ["github", "https://github.com/payasvaishnav"],
  ["linkedin", "https://linkedin.com/in/payasv"],
  ["twitter", "https://x.com/payasvaishnav"],
  ["email", "mailto:replypkv@gmail.com"],
];

export const PAGES: Record<string, string> = {
  home: "/",
  library: "/library/",
  thoughts: "/thoughts/",
  "systems-lab": "/systems-lab/",
  lab: "/systems-lab/",
  collection: "/collection/",
  fun: "/fun/",
  play: "/fun/",
  support: "/support/",
  policies: "/policies/",
};

const LIMIT = 5;
const WINDOW_MS = 60_000;

export const COMMANDS = [
  "help", "ls", "cat", "open", "grep", "whoami", "social", "theme", "neofetch",
  "curl", "outage", "matrix", "snow", "cowsay", "history", "date", "echo",
  "sudo", "clear", "exit", "snake", "type", "random",
];

export const slugOf = (entry: Entry) => entry.url.split("/").filter(Boolean).pop() ?? "";

function Run({ ctx, command, children }: { ctx: Context; command: string; children?: ReactNode }) {
  return (
    <button type="button" className="term-link" onClick={() => ctx.run(command)}>
      {children ?? command}
    </button>
  );
}

const tone = (kind: "ok" | "warn" | "bad" | "dim" | "hi", text: ReactNode) => (
  <span className={`term-${kind}`}>{text}</span>
);

function findEntry(entries: Entry[], query: string) {
  const q = query.toLowerCase().replace(/\/$/, "");
  return (
    entries.find((entry) => slugOf(entry).toLowerCase() === q) ??
    entries.find((entry) => slugOf(entry).toLowerCase().includes(q) || entry.title.toLowerCase().includes(q))
  );
}

const HELP: [string, string][] = [
  ["ls", "list posts"],
  ["cat <post>", "peek inside one"],
  ["open <post>", "go read it"],
  ["grep <word>", "search"],
  ["whoami", "about me"],
  ["social", "find me"],
  ["curl /api", "rate limiter"],
  ["outage", "on-call game"],
  ["snake", "the classic"],
  ["type", "typing speed"],
  ["random", "surprise me"],
  ["!!", "repeat last"],
  ["Tab / →", "autocomplete"],
  ["theme", "light / dark"],
  ["neofetch", "system info"],
  ["matrix", "you know"],
  ["snow", "it's December"],
  ["cowsay", "moo"],
  ["clear", "wipe screen"],
  ["exit", "close"],
];

function Table({ rows }: { rows: [ReactNode, string][] }) {
  return (
    <div className="term-table">
      {rows.map(([name, about]) => (
        <div key={about} className="term-row">
          <span className="term-hi">{name}</span>
          <span className="term-dim">{about}</span>
        </div>
      ))}
    </div>
  );
}

// The floating bot in pixels. "e" cells are the eyes (they blink), "a" the antenna tip.
const PIXEL_BOT = [
  ".....aa.....",
  ".....##.....",
  "..########..",
  ".#........#.",
  "##.ee..ee.##",
  "##.ee..ee.##",
  ".#........#.",
  ".#..####..#.",
  "..########..",
  "...##..##...",
];

function PixelBot() {
  return (
    <svg className="term-pixel" viewBox="0 0 12 10" width="72" height="60" shapeRendering="crispEdges" aria-hidden="true">
      {PIXEL_BOT.flatMap((row, y) =>
        [...row].map((cell, x) =>
          cell === "." ? null : (
            <rect
              key={`${x}-${y}`}
              x={x}
              y={y}
              width="1"
              height="1"
              className={cell === "e" ? "px-eye" : cell === "a" ? "px-tip" : undefined}
            />
          ),
        ),
      )}
    </svg>
  );
}

function greeting() {
  const hour = new Date().getHours();
  if (hour < 5) return "Up late?";
  if (hour < 12) return "Good morning!";
  if (hour < 17) return "Good afternoon!";
  return "Good evening!";
}

export function Welcome({ run }: { run: (command: string) => void }) {
  return (
    <div className="term-welcome">
      <PixelBot />
      <div>
        <span className="term-hi">{greeting()}</span>
        {"\n"}Welcome to Payas&apos;s corner of the internet.
        {"\n"}Type <button type="button" className="term-link is-inline" onClick={() => run("help")}>help</button>{" "}for options.
      </div>
    </div>
  );
}

function help(ctx: Context) {
  ctx.print(<Table rows={HELP} />);
}

function hitApi(ctx: Context, args: string[]) {
  const flag = args.indexOf("-n");
  const count = Math.min(Math.max(Number(args[flag + 1]) || 1, 1), 20);
  const times = flag === -1 ? 1 : count;

  for (let i = 0; i < times; i += 1) {
    const now = Date.now();
    ctx.session.hits = ctx.session.hits.filter((at) => now - at < WINDOW_MS);
    if (ctx.session.hits.length < LIMIT) {
      ctx.session.hits.push(now);
      ctx.print(<>{tone("ok", "HTTP 200")} accepted · remaining {LIMIT - ctx.session.hits.length}</>);
    } else {
      const retry = Math.ceil((ctx.session.hits[0] + WINDOW_MS - now) / 1000);
      ctx.print(<>{tone("bad", "HTTP 429")} slow down · retry after {retry}s</>);
    }
  }
  ctx.print(
    tone("dim", <>sliding window, {LIMIT} per 60s, running in your browser. The real one: <Run ctx={ctx} command="open distributed-rate-limiter" /></>),
  );
}

/* ---------- typing test ---------- */

const SENTENCES = [
  "a retry without backoff is just a slower denial of service",
  "the network is reliable is the first lie of distributed systems",
  "exactly once delivery is at least once plus idempotency",
  "cache invalidation and naming things are still the hard parts",
];

function startTyping(ctx: Context) {
  const text = SENTENCES[Math.floor(Math.random() * SENTENCES.length)];
  ctx.session.typing = { text, start: Date.now() };
  ctx.print(<>Type this and press Enter (or quit):{"\n"}<span className="term-hi term-nocopy">{text}</span></>);
}

function scoreTyping(ctx: Context, input: string) {
  const { text, start } = ctx.session.typing!;
  ctx.session.typing = null;
  if (input === "quit") return ctx.print(tone("dim", "typing test cancelled"));
  const minutes = (Date.now() - start) / 60_000;
  const right = [...text].filter((char, i) => input[i] === char).length;
  const accuracy = Math.round((right / Math.max(text.length, input.length)) * 100);
  ctx.print(
    <>
      {tone("ok", `${Math.round(right / 5 / minutes)} wpm`)} · accuracy {accuracy}% · <Run ctx={ctx} command="type">again</Run>
    </>,
  );
}

/* ---------- commands ---------- */

export async function execute(input: string, ctx: Context) {
  const [raw = "", ...args] = input.trim().split(/\s+/);
  const name = raw.toLowerCase();
  const rest = args.join(" ");

  if (!name) return;
  if (name === "clear") return ctx.clear();
  if (name === "exit") return ctx.close();
  if (ctx.session.typing) return scoreTyping(ctx, input.trim());
  if (outageStep(ctx, name)) return;

  switch (name) {
    case "help":
    case "?":
      return help(ctx);

    case "ls": {
      const entries = await ctx.entries();
      for (const section of ["Library", "Systems Lab", "Thoughts"]) {
        if (!entries.some((entry) => entry.section === section)) continue;
        ctx.print(tone("warn", `~/${section.toLowerCase().replace(" ", "-")}`));
        entries
          .filter((entry) => entry.section === section)
          .forEach((entry) =>
            ctx.print(<div className="term-item"><Run ctx={ctx} command={`cat ${slugOf(entry)}`}>{entry.title}</Run></div>),
          );
      }
      return;
    }

    case "cat": {
      if (!rest) return ctx.print("usage: cat <post>   (try ls)");
      const entry = findEntry(await ctx.entries(), rest);
      if (!entry) return ctx.print(tone("bad", `cat: ${rest}: no such post`));
      return ctx.print(
        <>
          {tone("hi", entry.title)}
          {"\n"}{entry.description}
          {entry.headings.slice(0, 8).map((heading, i) => <span key={i} className="term-dim">{"\n"}  ## {heading}</span>)}
          {"\n"}<Run ctx={ctx} command={`open ${slugOf(entry)}`}>read it →</Run>
        </>,
      );
    }

    case "open":
    case "cd": {
      const target = rest.toLowerCase().replace(/^~?\/?|\/$/g, "");
      if (!target || target === "..") return ctx.navigate("/");
      const url = Object.hasOwn(PAGES, target) ? PAGES[target] : findEntry(await ctx.entries(), target)?.url;
      if (!url) return ctx.print(tone("bad", `open: ${rest}: not found`));
      ctx.print(tone("ok", `→ ${url}`));
      return ctx.navigate(url);
    }

    case "grep": {
      if (!rest) return ctx.print("usage: grep <word>");
      const q = rest.toLowerCase();
      const matches = (await ctx.entries()).filter((entry) =>
        [entry.title, entry.description, ...entry.headings].join(" ").toLowerCase().includes(q),
      );
      if (!matches.length) return ctx.print(tone("dim", "no matches"));
      return matches.forEach((entry) =>
        ctx.print(<><Run ctx={ctx} command={`cat ${slugOf(entry)}`}>{slugOf(entry)}</Run> {tone("dim", entry.title)}</>),
      );
    }

    case "whoami":
      return ctx.print(
        <>
          {tone("hi", "Payas Vaishnav")}, India. Software Engineer joining Visa soon.
          {"\n"}Distributed systems, infrastructure, financial tech. Plays tabla and ukulele.
        </>,
      );

    case "social":
    case "contact":
      return LINKS.forEach(([label, href]) =>
        ctx.print(<><a className="term-link" href={href} target="_blank" rel="noopener noreferrer">{label}</a></>),
      );

    case "theme": {
      const next = rest === "dark" || rest === "light"
        ? rest
        : document.documentElement.dataset.theme === "dark" ? "light" : "dark";
      document.documentElement.dataset.theme = next;
      try {
        window.localStorage.setItem("theme", next);
      } catch {
        // storage unavailable: theme still applies to this page
      }
      window.dispatchEvent(new Event("theme-change"));
      return ctx.print(`theme → ${next}`);
    }

    case "neofetch": {
      const entries = await ctx.entries();
      return ctx.print(
        <>
          {tone("hi", "   ___   ___\n  | _ \\ | _ \\\n  |  _/ |  _/\n  |_|   |_|\n")}
          {"\n"}host     payasvaishnav.xyz
          {"\n"}kernel   Next.js on GitHub Pages
          {"\n"}shell    pv-sh 1.0
          {"\n"}posts    {entries.length}
          {"\n"}screen   {window.innerWidth}x{window.innerHeight}
          {"\n"}theme    {document.documentElement.dataset.theme ?? "light"}
        </>,
      );
    }

    case "curl":
      return hitApi(ctx, args);

    case "outage":
      return startOutage(ctx);

    case "snake":
      return ctx.snake();

    case "type":
      return startTyping(ctx);

    case "random": {
      const entries = await ctx.entries();
      const entry = entries[Math.floor(Math.random() * entries.length)];
      return ctx.run(`cat ${slugOf(entry)}`);
    }

    case "matrix":
      ctx.print(tone("ok", "Wake up, Neo…"));
      return ctx.matrix();

    case "snow":
      return ctx.snow();

    case "cowsay": {
      const text = rest || "moo";
      const bar = "-".repeat(Math.min(text.length, 40) + 2);
      return ctx.print(` ${bar}\n< ${text} >\n ${bar}\n    \\   ^__^\n     \\  (oo)\\_______\n        (__)\\       )\\/\\\n            ||----w |\n            ||     ||`);
    }

    case "history":
      return ctx.print(ctx.session.history.map((line, i) => `${i + 1}  ${line}`).join("\n"));

    case "date":
      return ctx.print(new Date().toString());

    case "echo":
      return ctx.print(rest);

    case "sudo":
      return ctx.print(
        rest.startsWith("hire")
          ? <>{tone("ok", "[sudo] access granted.")} Excellent decision. <a className="term-link" href="mailto:replypkv@gmail.com?subject=sudo%20hire-me">send the offer →</a></>
          : tone("bad", "visitor is not in the sudoers file. This incident will be reported. (try: sudo hire-me)"),
      );

    case "rm":
      return ctx.print(tone("bad", "Nice try."));

    default: {
      // Not a command: answer small talk, like a (very simple) chatbot would.
      const text = input.toLowerCase();
      const guess = didYouMean(name);
      if (guess) {
        const fixed = [guess, ...args].join(" ");
        return ctx.print(<>{tone("bad", `command not found: ${name}`)} · did you mean <Run ctx={ctx} command={fixed} />?</>);
      }
      if (/\b(hi|hello|hey|yo)\b/.test(text)) return ctx.print(<>Hey. Type <Run ctx={ctx} command="help" />.</>);
      if (/who|about|payas/.test(text)) return ctx.run("whoami");
      if (/post|blog|article|read|project/.test(text)) return ctx.run("ls");
      if (/hire|job|contact|reach|email/.test(text)) return ctx.run("social");
      if (/game|play|fun|bored/.test(text)) return ctx.run("outage");
      return ctx.print(<>{tone("bad", `command not found: ${name}`)} · try <Run ctx={ctx} command="help" /></>);
    }
  }
}
