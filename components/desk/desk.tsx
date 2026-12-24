"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { remark } from "remark";
import gfm from "remark-gfm";
import html from "remark-html";
import { prepareFile } from "./files";
import { REPO, listPosts, publish, readPost, toBase64 } from "./github";
import { blankPost, parsePost, serializePost, slugify, type Fields, type Parsed } from "./post";
import { forgetVault, hasVault, openVault, saveVault, subscribeVault } from "./vault";
import "./desk.css";

const MIN_PASSWORD = 8;
const IDLE_LIMIT = 30 * 60_000;
const BACKUP_KEY = "desk-backup";
const TOKEN_URL = "https://github.com/settings/personal-access-tokens/new";

// `from` and `live` describe the copy on GitHub; `slug` and `fields` what you're editing.
type Draft = Parsed & { slug: string; sha: string | null; from: string | null; live: boolean };
type Pending = { path: string; blob: Blob; url: string };
type Summary = Fields & { slug: string };

const errorText = (error: unknown) => (error instanceof Error ? error.message : "Something went wrong.");

// 2026-12-24 -> 24 Dec 2026
const niceDate = (date: string) => {
  const parsed = new Date(`${date}T00:00:00`);
  return Number.isNaN(parsed.getTime()) ? date : parsed.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
};

function readBackup(): Draft | null {
  try {
    return JSON.parse(window.localStorage.getItem(BACKUP_KEY) ?? "null");
  } catch {
    return null;
  }
}

// First visit on a device: paste a token and choose a password. After that, just the password.
function SignIn({ onToken }: { onToken: (token: string) => void }) {
  const known = useSyncExternalStore(subscribeVault, hasVault, () => false);
  const [token, setToken] = useState("");
  const [password, setPassword] = useState("");
  const [again, setAgain] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    if (!known) {
      if (!token.trim()) return setProblem("Paste your GitHub token.");
      if (password.length < MIN_PASSWORD) return setProblem(`Use at least ${MIN_PASSWORD} characters. A few unrelated words works well.`);
      if (password !== again) return setProblem("The passwords don't match.");
    }
    setBusy(true);
    setProblem("");
    try {
      if (known) return onToken(await openVault(password));
      await saveVault(token.trim(), password);
      onToken(token.trim());
    } catch (error) {
      setProblem(errorText(error));
      setBusy(false);
    }
  }

  return (
    <form className="desk-signin" onSubmit={submit}>
      <h1>Desk</h1>
      {known ? (
        <p>Enter your password.</p>
      ) : (
        <>
          <p>Set up this device. Your token is encrypted with the password before it&apos;s stored.</p>
          <ol>
            <li><a href={TOKEN_URL} target="_blank" rel="noopener noreferrer">Create a fine-grained token</a> with an expiry date.</li>
            <li>Repository access: only <code>{REPO.split("/")[1]}</code>.</li>
            <li>Permissions: <b>Contents → Read and write</b>.</li>
          </ol>
          <input type="password" value={token} onChange={(e) => setToken(e.target.value)} placeholder="github_pat_…" aria-label="GitHub token" autoComplete="off" />
        </>
      )}
      <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder={known ? "Password" : "New password"} aria-label="Password" autoComplete={known ? "current-password" : "new-password"} autoFocus={known} />
      {!known && <input type="password" value={again} onChange={(e) => setAgain(e.target.value)} placeholder="New password, again" aria-label="Repeat password" autoComplete="new-password" />}
      <button type="submit" className="desk-primary" disabled={busy}>{busy ? "Checking…" : known ? "Unlock" : "Save and enter"}</button>
      {problem && <p className="desk-note is-bad" role="alert">{problem}</p>}
      {known && (
        <button type="button" className="desk-forget" onClick={() => window.confirm("Remove the stored token from this device? You'll need to paste a token again.") && forgetVault()}>
          Forgot password, or new token
        </button>
      )}
    </form>
  );
}

function Preview({ fields, body, pending }: { fields: Fields; body: string; pending: Pending[] }) {
  const [rendered, setRendered] = useState("");

  useEffect(() => {
    let stale = false;
    // Same Markdown processing as the live site.
    remark().use(gfm).use(html).process(body).then((result) => {
      let out = result.toString();
      // Files not uploaded yet are shown from this computer.
      for (const file of pending) out = out.replaceAll(`"/${file.path.slice("public/".length)}"`, `"${file.url}"`);
      if (!stale) setRendered(out);
    });
    return () => {
      stale = true;
    };
  }, [body, pending]);

  return (
    <div className="desk-preview">
      <h1 className="blog-post-title">{fields.title || "Untitled"}</h1>
      <p className="muted">{niceDate(fields.date)} · {Math.max(1, Math.ceil(body.split(/\s+/).filter(Boolean).length / 200))} min read</p>
      <hr />
      <article className="post-content" dangerouslySetInnerHTML={{ __html: rendered || "<p>Nothing written yet.</p>" }} />
    </div>
  );
}

// Toolbar buttons: the Markdown to put around the selection, or at the start of each selected line.
const TOOLS: { label: string; title: string; before?: string; after?: string; sample?: string; line?: string }[] = [
  { label: "B", title: "Bold (Ctrl+B)", before: "**", after: "**", sample: "bold text" },
  { label: "I", title: "Italic (Ctrl+I)", before: "_", after: "_", sample: "italic text" },
  { label: "Heading", title: "Heading", line: "## " },
  { label: "Link", title: "Link (Ctrl+K)", before: "[", after: "](https://)", sample: "link text" },
  { label: "List", title: "Bulleted list", line: "- " },
  { label: "Quote", title: "Quote", line: "> " },
  { label: "Code", title: "Code block", before: "```\n", after: "\n```", sample: "code" },
];
const SHORTCUTS: Record<string, number> = { b: 0, i: 1, k: 3 };

function Editor({ token, lock }: { token: string; lock: () => void }) {
  const [posts, setPosts] = useState<Summary[] | null>(null);
  const [filter, setFilter] = useState<"all" | "draft" | "live">("all");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [view, setView] = useState<"write" | "split" | "preview">("write");
  const [dirty, setDirty] = useState(false);
  const [pending, setPending] = useState<Pending[]>([]);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ text: string; bad?: boolean; commit?: string }>({ text: "" });
  const [backup, setBackup] = useState(readBackup);
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const fail = (error: unknown) => setStatus({ text: errorText(error), bad: true });

  useEffect(() => {
    listPosts(token)
      .then((slugs) =>
        Promise.all(
          slugs.map(async (slug) => ({ slug, ...parsePost((await readPost(token, slug)).source).fields })),
        ),
      )
      .then(setPosts, (error) => setStatus({ text: errorText(error), bad: true }));
  }, [token]);

  // Lock after half an hour without input, unless something is unsaved.
  useEffect(() => {
    if (dirty) return;
    let last = Date.now();
    const touch = () => {
      last = Date.now();
    };
    const events = ["keydown", "pointerdown", "pointermove"];
    events.forEach((name) => window.addEventListener(name, touch));
    // Compares clock times, so it still works after the computer sleeps.
    const timer = window.setInterval(() => Date.now() - last > IDLE_LIMIT && lock(), 15_000);
    return () => {
      window.clearInterval(timer);
      events.forEach((name) => window.removeEventListener(name, touch));
    };
  }, [dirty, lock]);

  // Keep a copy of unpublished text, so a closed tab doesn't lose it.
  useEffect(() => {
    if (!draft || !dirty) return;
    try {
      window.localStorage.setItem(BACKUP_KEY, JSON.stringify(draft));
    } catch {
      // storage full or blocked: the warning on leaving still applies
    }
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [draft, dirty]);

  function forgetBackup() {
    window.localStorage.removeItem(BACKUP_KEY);
    setBackup(null);
  }

  function show(next: Draft | null, changed = false) {
    setDraft(next);
    setDirty(changed);
    setPending([]);
    setView("write");
    setStatus({ text: "" });
    window.scrollTo(0, 0);
  }

  const mayLeave = () => !dirty || window.confirm("Discard your unpublished changes?");

  function leave(next: () => void) {
    if (!mayLeave()) return;
    forgetBackup();
    next();
  }

  async function openPost(slug: string) {
    forgetBackup();
    setStatus({ text: "Opening…" });
    try {
      const { source, sha } = await readPost(token, slug);
      const parsed = parsePost(source);
      show({ ...parsed, slug, sha, from: slug, live: parsed.fields.published });
    } catch (error) {
      fail(error);
    }
  }

  function edit(change: Partial<Draft>) {
    setDraft((current) => current && { ...current, ...change });
    setDirty(true);
  }

  function field<K extends keyof Fields>(key: K, value: Fields[K]) {
    if (!draft) return;
    const change: Partial<Draft> = { fields: { ...draft.fields, [key]: value } };
    // A new post's address follows its title until you type your own.
    if (key === "title" && !draft.from && draft.slug === slugify(draft.fields.title)) change.slug = slugify(String(value));
    edit(change);
  }

  // Types into the textarea the way a keyboard would, so Ctrl+Z still works.
  function insert(text: string) {
    const area = bodyRef.current!;
    area.focus();
    if (!document.execCommand("insertText", false, text)) {
      area.setRangeText(text, area.selectionStart, area.selectionEnd, "end");
      edit({ body: area.value });
    }
  }

  function format(tool: (typeof TOOLS)[number]) {
    const area = bodyRef.current!;
    const { selectionStart: start, selectionEnd: end, value } = area;
    area.focus();
    if (tool.line) {
      const from = value.lastIndexOf("\n", start - 1) + 1;
      area.setSelectionRange(from, end);
      insert(value.slice(from, end).split("\n").map((line) => tool.line + line).join("\n"));
      return;
    }
    const chosen = value.slice(start, end) || tool.sample!;
    insert(tool.before + chosen + tool.after);
    // Leave the words selected, ready to be typed over.
    area.setSelectionRange(start + tool.before!.length, start + tool.before!.length + chosen.length);
  }

  async function addFiles(files: File[]) {
    if (!draft) return;
    if (!draft.slug) return setStatus({ text: "Give the post a title before adding images.", bad: true });
    setView("write");
    for (const file of files) {
      try {
        const { blob, name, isImage } = await prepareFile(file);
        const path = `public/uploads/${draft.slug}/${name}`;
        setPending((current) => [...current, { path, blob, url: URL.createObjectURL(blob) }]);
        insert(`${isImage ? "!" : ""}[${file.name.replace(/\.[^.]+$/, "")}](/uploads/${draft.slug}/${name})\n`);
      } catch (error) {
        fail(error);
      }
    }
  }

  async function save() {
    if (!draft || busy) return;
    const { fields, from, live } = draft;
    const slug = draft.slug.replace(/^-+|-+$/g, "");
    const published = fields.published;
    if (!fields.title.trim() || !slug || !/^\d{4}-\d{2}-\d{2}$/.test(fields.date)) {
      return setStatus({ text: "Add a title and a date first.", bad: true });
    }
    if (from && from !== slug && !window.confirm(`Change the address from /library/${from}/ to /library/${slug}/?\n\nOld links will stop working, and comments won't carry over.`)) return;
    if (published && !live && !window.confirm(`Publish “${fields.title.trim()}” to the live site?`)) return;
    if (!published && live && !window.confirm("Take this post off the live site?")) return;
    setBusy(true);
    setStatus({ text: "Saving to GitHub…" });
    try {
      const source = serializePost(draft);
      // Only upload files the post still links to.
      const uploads = await Promise.all(
        pending
          .filter((file) => draft.body.includes(file.path.slice("public".length)))
          .map(async (file) => ({ path: file.path, base64: await toBase64(file.blob) })),
      );
      const message = `${published ? "Post" : "Draft"}: ${fields.title.trim()}`;
      const result = await publish(token, { slug, from, source, openedSha: draft.sha, message }, uploads);
      const saved = parsePost(source);
      setDraft({ ...saved, slug, sha: result.sha, from: slug, live: published });
      setPending([]);
      setDirty(false);
      forgetBackup();
      setPosts((current) => [...(current ?? []).filter((post) => post.slug !== slug && post.slug !== from), { slug, ...saved.fields }]);
      setStatus({
        text: published ? "Published. It goes live in a minute or two." : "Draft saved. It's hidden on the site.",
        commit: result.commit,
      });
    } catch (error) {
      fail(error);
    } finally {
      setBusy(false);
    }
  }

  const message = status.text && (
    <p className={status.bad ? "desk-note is-bad" : "desk-note"} role="status">
      {status.text}{" "}
      {status.commit && <a href={`https://github.com/${REPO}/actions`} target="_blank" rel="noopener noreferrer">Watch the deploy</a>}
    </p>
  );

  if (!draft) {
    const drafts = posts?.filter((post) => !post.published).length ?? 0;
    const shown = (posts ?? [])
      .filter((post) => filter === "all" || post.published === (filter === "live"))
      .sort((a, b) => Number(a.published) - Number(b.published) || b.date.localeCompare(a.date));
    return (
      <div className="desk">
        <header className="desk-head">
          <h1>Your posts</h1>
          <button type="button" className="desk-link" onClick={lock}>Lock</button>
          <button type="button" className="desk-primary" onClick={() => leave(() => show({ ...blankPost(), slug: "", sha: null, from: null, live: false }))}>
            + New post
          </button>
        </header>
        {backup && (
          <div className="desk-banner">
            <span>Unsaved work: <b>{backup.fields.title || "an untitled post"}</b>. Images in it need adding again.</span>
            <button type="button" onClick={() => { show({ ...backup, from: backup.from ?? (backup.sha ? backup.slug : null), live: backup.live ?? false }, true); setBackup(null); }}>Continue writing</button>
            <button type="button" className="desk-link" onClick={forgetBackup}>Discard</button>
          </div>
        )}
        <div className="desk-tabs">
          {([["all", "All", posts?.length ?? 0], ["draft", "Drafts", drafts], ["live", "Published", (posts?.length ?? 0) - drafts]] as const).map(([key, label, count]) => (
            <button key={key} type="button" aria-pressed={filter === key} onClick={() => setFilter(key)}>
              {label} <span>{count}</span>
            </button>
          ))}
        </div>
        {message}
        {!posts && !status.bad && <p className="desk-note">Loading your posts…</p>}
        {posts && !shown.length && <p className="desk-note">Nothing here yet.</p>}
        <ul className="desk-list">
          {shown.map((post) => (
            <li key={post.slug}>
              <button type="button" onClick={() => openPost(post.slug)}>
                <span className="desk-list-title">{post.title || post.slug}</span>
                <span className="desk-list-date">{niceDate(post.date)}</span>
                <span className={post.published ? "desk-badge" : "desk-badge is-draft"}>{post.published ? "Published" : "Draft"}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  const { fields, live } = draft;
  const words = draft.body.split(/\s+/).filter(Boolean).length;
  const action = fields.published ? (live ? "Update" : "Publish") : live ? "Unpublish" : "Save draft";

  return (
    <div
      className="desk"
      onKeyDown={(e) => {
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") { e.preventDefault(); save(); }
      }}
    >
      <div className="desk-bar">
        <header className="desk-head">
          <button type="button" className="desk-link" onClick={() => leave(() => show(null))}>← All posts</button>
          <span className="desk-state">
            <span className={live ? "desk-badge" : "desk-badge is-draft"}>{live ? "Live" : "Draft"}</span>
            {dirty ? "Not saved" : draft.sha ? "Saved" : ""}
          </span>
          <button type="button" className="desk-primary" title="Ctrl+S" disabled={busy} onClick={save}>
            {busy ? "Working…" : action}
          </button>
        </header>
        {message}
      </div>

      <fieldset disabled={busy}>
        <input className="desk-title" value={fields.title} onChange={(e) => field("title", e.target.value)} placeholder="Post title" aria-label="Title" autoFocus={!draft.sha} />

        <details className="desk-settings" open>
          <summary>Post settings</summary>
          <div className="desk-fields">
            <label className="desk-wide">Description<input value={fields.description} onChange={(e) => field("description", e.target.value)} placeholder="A sentence or two, shown in the Library and link previews" /></label>
            <label className="desk-wide">Summary<input value={fields.summary} onChange={(e) => field("summary", e.target.value)} placeholder="A few words" /></label>
            <label>Tags, separated by commas<input value={fields.tags} onChange={(e) => field("tags", e.target.value)} placeholder="systems, ai" /></label>
            <label>Date<input type="date" value={fields.date} onChange={(e) => field("date", e.target.value)} /></label>
            <label>Type
              <select value={fields.type} onChange={(e) => field("type", e.target.value)}>
                <option>Original</option>
                <option>Curated</option>
              </select>
            </label>
            <label>Published
              <select value={String(fields.published)} onChange={(e) => field("published", e.target.value === "true")}>
                <option value="false">false (draft, hidden)</option>
                <option value="true">true (on the site)</option>
              </select>
            </label>
            <label className="desk-wide">Web address
              <span className="desk-address">
                /library/<input value={draft.slug} placeholder="made from the title" onChange={(e) => edit({ slug: e.target.value.replace(/[^A-Za-z0-9-]/g, "-") })} />/
              </span>
            </label>
          </div>
        </details>

        <div className="desk-tabs">
          {([["write", "Write"], ["split", "Side by side"], ["preview", "Preview"]] as const).map(([key, label]) => (
            <button key={key} type="button" className={key === "split" ? "desk-split-tab" : undefined} aria-pressed={view === key} onClick={() => setView(key)}>{label}</button>
          ))}
          <span className="desk-count">{words} words · {Math.max(1, Math.round(words / 200))} min read</span>
        </div>

        <div className={view === "split" ? "desk-panes is-split" : "desk-panes"}>
          <div hidden={view === "preview"}>
            <div className="desk-toolbar">
              {TOOLS.map((tool) => (
                <button key={tool.label} type="button" title={tool.title} onClick={() => format(tool)}>{tool.label}</button>
              ))}
              <button type="button" className="desk-image" onClick={() => fileRef.current?.click()}>Add image or file</button>
              <input ref={fileRef} type="file" multiple hidden onChange={(e) => { addFiles([...(e.target.files ?? [])]); e.target.value = ""; }} />
            </div>
            <textarea
              ref={bodyRef}
              value={draft.body}
              aria-label="Post body in Markdown"
              placeholder="Start writing… You can paste or drop images straight in."
              onChange={(e) => edit({ body: e.target.value })}
              onKeyDown={(e) => {
                const tool = (e.ctrlKey || e.metaKey) && TOOLS[SHORTCUTS[e.key.toLowerCase()]];
                if (tool) { e.preventDefault(); return format(tool); }
                if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing) return;
                // Enter inside a list or quote starts the next item; on an empty item it ends the list.
                const { value, selectionStart: at, selectionEnd } = e.currentTarget;
                const from = value.lastIndexOf("\n", at - 1) + 1;
                const match = /^(\s*)([-*]|\d+\.|>) /.exec(value.slice(from, at));
                if (!match || at !== selectionEnd) return;
                e.preventDefault();
                if (match[0].length === at - from) {
                  e.currentTarget.setSelectionRange(from, at);
                  insert("\n");
                } else {
                  const mark = match[2].endsWith(".") ? `${parseInt(match[2], 10) + 1}.` : match[2];
                  insert(`\n${match[1]}${mark} `);
                }
              }}
              onPaste={(e) => {
                const files = [...e.clipboardData.files];
                if (files.length) { e.preventDefault(); addFiles(files); }
              }}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                const files = [...e.dataTransfer.files];
                if (files.length) { e.preventDefault(); addFiles(files); }
              }}
            />
          </div>
          {view !== "write" && <Preview fields={fields} body={draft.body} pending={pending} />}
        </div>
      </fieldset>
    </div>
  );
}

// The unlocked token is held in memory only, so reloading the page locks it again.
export default function Desk() {
  const [token, setToken] = useState("");
  // false while the static page is being prerendered
  const ready = useSyncExternalStore(subscribeVault, () => true, () => false);
  if (!ready) return null;
  return token ? <Editor token={token} lock={() => setToken("")} /> : <SignIn onToken={setToken} />;
}
