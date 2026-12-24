import { COMMANDS, PAGES, slugOf, type Entry } from "./commands";
import { OUTAGE_WORDS } from "./outage";

const FIXED: Record<string, string[]> = {
  theme: ["dark", "light"],
  curl: ["/api", "/api -n 8"],
  sudo: ["hire-me"],
};

/**
 * Whole-line completions. `options` is what Tab cycles through (commands and
 * arguments only); `ghost` is the grey hint, which prefers your own history.
 */
export function complete(value: string, entries: Entry[], history: string[], inOutage: boolean) {
  if (!value.trim()) return { ghost: "", options: [] as string[] };

  let all: string[];
  const space = value.indexOf(" ");
  if (inOutage) {
    all = OUTAGE_WORDS;
  } else if (space === -1) {
    all = [...COMMANDS].sort();
  } else {
    const command = value.slice(0, space);
    const slugs = entries.map(slugOf);
    const args =
      command === "cat" ? slugs
      : command === "open" || command === "cd" ? [...Object.keys(PAGES), ...slugs]
      : Object.hasOwn(FIXED, command) ? FIXED[command]
      : [];
    all = args.map((arg) => `${command} ${arg}`);
  }

  // Post names have capitals; nobody types them that way.
  const fits = (line: string) => line.toLowerCase().startsWith(value.toLowerCase()) && line !== value;
  const options = all.filter(fits);
  const past = inOutage ? undefined : [...history].reverse().find((line) => line.startsWith(value) && line !== value);
  return { ghost: past ?? options[0] ?? "", options };
}

/** Commands that expect something after them, so completing adds a space. */
export const TAKES_ARGS = ["cat", "open", "grep", "theme", "curl", "sudo", "cowsay", "echo"];

function distance(a: string, b: string) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i += 1) {
    const next = [i];
    for (let j = 1; j <= b.length; j += 1) {
      next[j] = Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    row = next;
  }
  return row[b.length];
}

/** The closest command to a typo, if there is one. */
export function didYouMean(word: string): string | undefined {
  if (word.length < 3) return undefined;
  return COMMANDS.map((command) => [command, distance(word, command)] as const)
    .filter(([, d]) => d <= (word.length < 4 ? 1 : 2))
    .sort((a, b) => a[1] - b[1])[0]?.[0];
}
