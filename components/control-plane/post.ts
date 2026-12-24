// Reading and writing a post's Markdown file, in the browser.

export type Fields = {
  title: string;
  date: string;
  description: string;
  summary: string;
  tags: string;
  type: string;
  published: boolean;
};

export type Parsed = { frontmatter: string[]; fields: Fields; body: string };

export function today() {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
}

export const slugify = (text: string) =>
  text.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

export const blankPost = (): Parsed => ({
  frontmatter: [],
  fields: { title: "", date: today(), description: "", summary: "", tags: "", type: "Original", published: false },
  body: "",
});

function unquote(value: string) {
  if (value.startsWith('"')) {
    try {
      return String(JSON.parse(value));
    } catch {
      return value.slice(1, -1);
    }
  }
  return value.startsWith("'") ? value.slice(1, -1).replace(/''/g, "'") : value;
}

// A tag with characters that mean something in YAML is quoted, or it would break the build.
const yamlTag = (tag: string) => (/^\w[\w +.-]*#*$/.test(tag) ? tag : JSON.stringify(tag));

const lineKey = (line: string) => /^([A-Za-z_][\w-]*):/.exec(line)?.[1];

function readFields(lines: string[]): Fields {
  const get = (key: string) => {
    const line = lines.find((item) => lineKey(item) === key);
    return line === undefined ? undefined : line.slice(key.length + 1).trim();
  };
  return {
    title: unquote(get("title") ?? ""),
    date: unquote(get("date") ?? ""),
    description: unquote(get("description") ?? ""),
    summary: unquote(get("summary") ?? ""),
    tags: (get("tags") ?? "").replace(/^\[|\]$/g, "").split(",").map((tag) => unquote(tag.trim())).join(", "),
    type: unquote(get("type") ?? "Original"),
    // Same rule as the site: published unless it says false.
    published: get("published") !== "false",
  };
}

export function parsePost(source: string): Parsed {
  const text = source.replace(/\r\n/g, "\n");
  const match = /^---\n([\s\S]*?)\n---\n?/.exec(text);
  const frontmatter = match ? match[1].split("\n") : [];
  return { frontmatter, fields: readFields(frontmatter), body: text.slice(match?.[0].length ?? 0) };
}

const write: { [K in keyof Fields]: (value: Fields[K]) => string } = {
  title: (value) => JSON.stringify(value),
  date: (value) => value,
  published: (value) => String(value),
  tags: (value) => `[${value.split(",").map((tag) => tag.trim()).filter(Boolean).map(yamlTag).join(", ")}]`,
  type: (value) => value,
  description: (value) => JSON.stringify(value),
  summary: (value) => JSON.stringify(value),
};

/** Only lines whose value changed are rewritten; other keys and formatting stay as they were. */
export function serializePost({ frontmatter, fields, body }: Parsed): string {
  const before = readFields(frontmatter);
  const lines = [...frontmatter];

  for (const key of Object.keys(write) as (keyof Fields)[]) {
    const at = lines.findIndex((line) => lineKey(line) === key);
    // Leave unchanged lines alone, and don't add empty ones.
    if (at === -1 ? fields[key] === "" : fields[key] === before[key]) continue;
    const line = `${key}: ${(write[key] as (value: Fields[typeof key]) => string)(fields[key])}`;
    if (at === -1) lines.push(line);
    else lines[at] = line;
  }

  return `---\n${lines.join("\n")}\n---\n${body.replace(/\n*$/, "\n")}`;
}
