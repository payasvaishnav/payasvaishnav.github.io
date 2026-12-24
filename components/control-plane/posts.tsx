"use client";

import { useEffect, useState } from "react";
import { backUpImage, backedUpImages, clearImageBackup } from "./image-backup";
import { commit, listPosts, readFile, type Change } from "./github";
import MarkdownEditor, { uploadChanges, type Pending } from "./markdown-editor";
import { blankPost, parsePost, serializePost, slugify, type Fields, type Parsed } from "./post";
import { LIVE_SOON, Message, useTask, type SectionProps } from "./shared";

const BACKUP_KEY = "desk-backup";

// `from` and `live` describe the copy on GitHub; `slug` and `fields` what you're editing.
type Draft = Parsed & { slug: string; sha: string | null; from: string | null; live: boolean };
type Summary = Fields & { slug: string };

const fileOf = (slug: string) => `content/${slug}.md`;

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

export default function Posts({ token, setDirty: report }: SectionProps) {
  const [posts, setPosts] = useState<Summary[] | null>(null);
  const [filter, setFilter] = useState<"all" | "draft" | "live">("all");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [dirty, setDirty] = useState(false);
  const [pending, setPending] = useState<Pending[]>([]);
  const [backup, setBackup] = useState(readBackup);
  const { busy, status, setStatus, fail, run } = useTask();

  useEffect(() => report(dirty), [dirty, report]);

  useEffect(() => {
    listPosts(token)
      .then((slugs) =>
        Promise.all(slugs.map(async (slug) => ({ slug, ...parsePost((await readFile(token, fileOf(slug))).text).fields }))),
      )
      .then(setPosts, fail);
    // Loads once; `fail` is new on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  // Keep a copy of unpublished text, so a closed tab doesn't lose it.
  useEffect(() => {
    if (!draft || !dirty) return;
    try {
      window.localStorage.setItem(BACKUP_KEY, JSON.stringify(draft));
    } catch {
      // storage full or blocked: the warning on leaving still applies
    }
  }, [draft, dirty]);

  // Storage may be blocked or full; the text backup and the warning on leaving still apply.
  useEffect(() => {
    if (dirty) pending.forEach((image) => backUpImage(image).catch(() => {}));
  }, [pending, dirty]);

  async function restore(saved: Draft) {
    const images = await backedUpImages().catch(() => []);
    show({ ...saved, from: saved.from ?? (saved.sha ? saved.slug : null), live: saved.live ?? false }, true);
    setPending(
      images
        .filter((image) => saved.body.includes(image.path.slice("public".length)))
        .map((image) => ({ ...image, url: URL.createObjectURL(image.blob) })),
    );
    setBackup(null);
  }

  function forgetBackup() {
    clearImageBackup().catch(() => {});
    window.localStorage.removeItem(BACKUP_KEY);
    setBackup(null);
  }

  function show(next: Draft | null, changed = false) {
    setDraft(next);
    setDirty(changed);
    setPending([]);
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
    await run("Opening…", async () => {
      const { text, sha } = await readFile(token, fileOf(slug));
      const parsed = parsePost(text);
      setDraft({ ...parsed, slug, sha, from: slug, live: parsed.fields.published });
      setDirty(false);
      setPending([]);
      window.scrollTo(0, 0);
    });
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

  async function save() {
    if (!draft || busy) return;
    const { fields, from, live, sha } = draft;
    const slug = draft.slug.replace(/^-+|-+$/g, "");
    const published = fields.published;
    if (!fields.title.trim() || !slug || !/^\d{4}-\d{2}-\d{2}$/.test(fields.date)) {
      return setStatus({ text: "Add a title and a date first.", bad: true });
    }
    if (from && from !== slug && !window.confirm(`Change the address from /library/${from}/ to /library/${slug}/?\n\nOld links will stop working, and comments won't carry over.`)) return;
    if (published && !live && !window.confirm(`Publish “${fields.title.trim()}” to the live site?`)) return;
    if (!published && live && !window.confirm("Take this post off the live site?")) return;
    await run("Saving to GitHub…", async () => {
      const source = serializePost(draft);
      const renamed = from !== null && from !== slug;
      const changes: Change[] = [
        { path: fileOf(slug), text: source, expect: renamed || !from ? null : sha },
        ...(renamed ? [{ path: fileOf(from), expect: sha }] : []),
        ...(await uploadChanges(pending, draft.body)),
      ];
      const result = await commit(token, changes, `${published ? "Post" : "Draft"}: ${fields.title.trim()}`);
      const saved = parsePost(source);
      setDraft({ ...saved, slug, sha: result.shas[fileOf(slug)], from: slug, live: published });
      setPending([]);
      setDirty(false);
      forgetBackup();
      setPosts((current) => [...(current ?? []).filter((post) => post.slug !== slug && post.slug !== from), { slug, ...saved.fields }]);
      return { text: published ? `Published. ${LIVE_SOON}` : "Draft saved. It's hidden on the site.", commit: result.commit };
    });
  }

  async function remove() {
    if (!draft?.from) return;
    const { from, sha, fields } = draft;
    if (!window.confirm(`Delete “${fields.title}” for good?`)) return;
    await run("Deleting…", async () => {
      const result = await commit(token, [{ path: fileOf(from), expect: sha }], `Remove: ${fields.title}`);
      setPosts((current) => (current ?? []).filter((post) => post.slug !== from));
      setDraft(null);
      setDirty(false);
      forgetBackup();
      return { text: `Deleted. ${LIVE_SOON}`, commit: result.commit };
    });
  }

  if (!draft) {
    const drafts = posts?.filter((post) => !post.published).length ?? 0;
    const shown = (posts ?? [])
      .filter((post) => filter === "all" || post.published === (filter === "live"))
      .sort((a, b) => Number(a.published) - Number(b.published) || b.date.localeCompare(a.date));
    return (
      <div className="cp">
        <header className="cp-head">
          <h1>Your posts</h1>
          <button type="button" className="cp-primary" onClick={() => leave(() => show({ ...blankPost(), slug: "", sha: null, from: null, live: false }))}>
            + New post
          </button>
        </header>
        {backup && (
          <div className="cp-banner">
            <span>Unsaved work: <b>{backup.fields.title || "an untitled post"}</b>.</span>
            <button type="button" onClick={() => restore(backup)}>Continue writing</button>
            <button type="button" className="cp-link" onClick={forgetBackup}>Discard</button>
          </div>
        )}
        <div className="cp-tabs">
          {([["all", "All", posts?.length ?? 0], ["draft", "Drafts", drafts], ["live", "Published", (posts?.length ?? 0) - drafts]] as const).map(([key, label, count]) => (
            <button key={key} type="button" aria-pressed={filter === key} onClick={() => setFilter(key)}>
              {label} <span>{count}</span>
            </button>
          ))}
        </div>
        <Message status={status} />
        {!posts && !status.bad && <p className="cp-note">Loading your posts…</p>}
        {posts && !shown.length && <p className="cp-note">Nothing here yet.</p>}
        <ul className="cp-list">
          {shown.map((post) => (
            <li key={post.slug}>
              <button type="button" onClick={() => openPost(post.slug)}>
                <span className="cp-list-title">{post.title || post.slug}</span>
                <span className="cp-list-date">{niceDate(post.date)}</span>
                <span className={post.published ? "cp-badge" : "cp-badge is-draft"}>{post.published ? "Published" : "Draft"}</span>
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
      className="cp"
      onKeyDown={(e) => {
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") { e.preventDefault(); save(); }
      }}
    >
      <div className="cp-bar">
        <header className="cp-head">
          <button type="button" className="cp-link" onClick={() => leave(() => show(null))}>← All posts</button>
          <span className="cp-state">
            <span className={live ? "cp-badge" : "cp-badge is-draft"}>{live ? "Live" : "Draft"}</span>
            {dirty ? "Not saved" : draft.sha ? "Saved" : ""}
          </span>
          <button type="button" className="cp-primary" title="Ctrl+S" disabled={busy} onClick={save}>
            {busy ? "Working…" : action}
          </button>
        </header>
        <Message status={status} />
      </div>

      <fieldset disabled={busy}>
        <input className="cp-title" value={fields.title} onChange={(e) => field("title", e.target.value)} placeholder="Post title" aria-label="Title" autoFocus={!draft.sha} />

        <details className="cp-settings" open>
          <summary>Post settings</summary>
          <div className="cp-fields">
            <label className="cp-wide">Description<input value={fields.description} onChange={(e) => field("description", e.target.value)} placeholder="A sentence or two, shown in the Library and link previews" /></label>
            <label className="cp-wide">Summary<input value={fields.summary} onChange={(e) => field("summary", e.target.value)} placeholder="A few words" /></label>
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
            <label className="cp-wide">Web address
              <span className="cp-address">
                /library/<input value={draft.slug} placeholder="made from the title" onChange={(e) => edit({ slug: e.target.value.replace(/[^A-Za-z0-9-]/g, "-") })} />/
              </span>
            </label>
          </div>
        </details>

        <MarkdownEditor
          key={draft.from ?? "new"}
          body={draft.body}
          onChange={(body) => edit({ body })}
          folder={draft.slug}
          pending={pending}
          setPending={setPending}
          onError={fail}
          header={
            <>
              <h1 className="blog-post-title">{fields.title || "Untitled"}</h1>
              <p className="muted">{niceDate(fields.date)} · {Math.max(1, Math.round(words / 200))} min read</p>
            </>
          }
        />
        {draft.from && <button type="button" className="cp-delete" onClick={remove}>Delete this post</button>}
      </fieldset>
    </div>
  );
}
