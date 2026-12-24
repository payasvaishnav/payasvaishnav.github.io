import type { ReactNode } from "react";
import type { Context } from "./commands";

export type Outage = { id: number; health: number; moves: number; clues: Set<string> };

const LOOK = ["status", "logs", "metrics", "deploys"] as const;
const ACT = ["restart", "scale", "flush", "rollback", "rotate", "coalesce"] as const;
export const OUTAGE_WORDS: string[] = [...LOOK, ...ACT, "quit"];

type Act = (typeof ACT)[number];
type Scenario = {
  page: string;
  clues: Record<(typeof LOOK)[number], string>;
  fix: Act;
  win: string;
  lesson: string;
};

const SCENARIOS: Scenario[] = [
  {
    page: "Delivery API is timing out. 2 billion presents are queued.",
    clues: {
      status: "delivery-api p99 8.4s · errors 31%\ndb connections 498/500 · cache hit rate 96%",
      logs: "WARN payment-gateway timeout, retrying\nWARN payment-gateway timeout, retrying\nERROR pool exhausted: no db connection",
      metrics: "inbound traffic: normal · outbound calls to gateway: 14x normal",
      deploys: 'v42 shipped 23:39 by santa: "simplify retry logic, remove backoff"',
    },
    fix: "rollback",
    win: "v42 rolled back. Retries back off again. p99 120ms.",
    lesson: "retries without backoff turned a slow gateway into a full outage.",
  },
  {
    page: "Every elf device just lost the sleigh API at exactly 00:00.",
    clues: {
      status: "sleigh-api healthy · load balancer healthy · requests reaching app: 0",
      logs: "ERROR tls handshake failed: certificate has expired\nERROR tls handshake failed: certificate has expired",
      metrics: "traffic dropped from 40k rps to 0 in one second. CPU idle.",
      deploys: "nothing shipped in 9 days. cert-renew cron disabled 3 months ago by 'temp fix'",
    },
    fix: "rotate",
    win: "New certificate is live. Handshakes succeed.",
    lesson: "an expired certificate takes down perfectly healthy servers. Alert on expiry dates.",
  },
  {
    page: "The naughty-or-nice lookup is melting the primary database.",
    clues: {
      status: "db CPU 100% · cache hit rate 4% · app pods healthy",
      logs: "INFO cache miss key=nice_list, querying db (x 9,000 in 1s)",
      metrics: "db load spikes every 60s, right when the nice_list TTL expires",
      deploys: "config: nice_list cache TTL lowered from 24h to 60s",
    },
    fix: "coalesce",
    win: "One request now rebuilds the key while the rest wait. DB CPU 12%.",
    lesson: "a hot key expiring causes a cache stampede. Coalesce the refills.",
  },
];

const DAMAGE: Record<Act, [number, string]> = {
  restart: [25, "Everything restarted and came back just as broken, with cold caches."],
  scale: [30, "More pods, same problem, now louder."],
  flush: [35, "You flushed the cache. Thundering herd. Why would you do that."],
  rollback: [20, "Rolled back to the previous build. Same errors. Not the deploy."],
  rotate: [20, "Fresh certificates. Lovely. Nothing changed."],
  coalesce: [20, "You added request coalescing to a problem that isn't about that."],
};

function Choices({ ctx, label, words }: { ctx: Context; label: string; words: readonly string[] }) {
  return (
    <div>
      <span className="term-dim">{label} </span>
      {words.map((word) => (
        <button key={word} type="button" className="term-link" onClick={() => ctx.run(word)}>{word}</button>
      ))}
    </div>
  );
}

function choices(ctx: Context) {
  ctx.print(
    <>
      <Choices ctx={ctx} label="look:" words={LOOK} />
      <Choices ctx={ctx} label="act: " words={[...ACT, "quit"]} />
    </>,
  );
}

const bar = (health: number) => {
  const filled = Math.max(health, 0) / 5;
  return `[${"█".repeat(filled)}${"░".repeat(20 - filled)}]`;
};

let last = -1;

export function startOutage(ctx: Context) {
  // never the same incident twice in a row
  let id = Math.floor(Math.random() * SCENARIOS.length);
  if (id === last) id = (id + 1) % SCENARIOS.length;
  last = id;
  ctx.session.outage = { id, health: 100, moves: 0, clues: new Set() };
  ctx.print(
    <>
      <span className="term-bad">🚨 PAGE · Christmas Eve</span>
      {"\n"}{SCENARIOS[id].page}
      {"\n"}You have one health bar. Find the cause before you touch anything.
    </>,
  );
  choices(ctx);
}

/** Returns true when the game consumed the command. */
export function outageStep(ctx: Context, name: string) {
  const game = ctx.session.outage;
  if (!game) return false;
  const scenario = SCENARIOS[game.id];
  const say = (kind: string, text: ReactNode) => ctx.print(<span className={kind}>{text}</span>);

  if (name === "quit") {
    ctx.session.outage = null;
    say("term-dim", "You muted the pager. Bold.");
  } else if ((LOOK as readonly string[]).includes(name)) {
    game.moves += 1;
    game.clues.add(name);
    say("", scenario.clues[name as (typeof LOOK)[number]]);
  } else if (name === scenario.fix) {
    const clues = game.clues.size;
    const rank = clues >= 2 && game.health === 100 ? "Staff SRE" : clues >= 2 ? "Solid on-call" : "Lucky intern";
    ctx.session.outage = null;
    say("term-ok", `✅ ${scenario.win} Christmas saved.`);
    ctx.print(
      <>
        postmortem: {scenario.lesson}
        {"\n"}health {game.health}/100 · moves {game.moves + 1} · clues {clues}/4 · rank <span className="term-hi">{rank}</span>
        {"\n"}<button type="button" className="term-link" onClick={() => ctx.run("outage")}>next incident →</button>
      </>,
    );
  } else if ((ACT as readonly string[]).includes(name)) {
    const [damage, message] = DAMAGE[name as Act];
    game.moves += 1;
    game.health -= damage;
    say("term-bad", message);
    say("", `health ${bar(game.health)}`);
    if (game.health <= 0) {
      ctx.session.outage = null;
      ctx.print(
        <>
          <span className="term-bad">💀 Christmas is cancelled.</span>{" "}
          <button type="button" className="term-link" onClick={() => ctx.run("outage")}>try again</button>
        </>,
      );
    }
  } else {
    choices(ctx);
  }
  return true;
}
