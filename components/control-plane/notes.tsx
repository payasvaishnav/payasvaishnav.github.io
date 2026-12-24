"use client";

import { useEffect, useState } from "react";
import { commit, readFile, type Change } from "./github";
import MarkdownEditor, { uploadChanges, type Pending } from "./markdown-editor";
import { parsePost, slugify } from "./post";
import { LIVE_SOON, Message, useTask, type SectionProps } from "./shared";

const REGISTRY = "data/systems.json";
const fileOf = (slug: string) => `content/systems-lab/${slug}.md`;

type System = { slug: string; title: string; description: string; technologies: string[]; repo: string; published: boolean };
type Draft = {
  isNew: boolean;
  system: System;
  tech: string;
  frontmatter: string[];
  title: string;
  description: string;
  body: string;
  sha: string | null;
};

const blank = (): Draft => ({
  isNew: true,
  system: { slug: "", title: "", description: "", technologies: [], repo: "", published: false },
  tech: "",
  frontmatter: [],
  title: "",
  description: "",
  body: "",
  sha: null,
});

export default function Notes({ token, setDirty: report }: SectionProps) {
  const [registry, setRegistry] = useState<{ systems: System[]; sha: string } | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [dirty, setDirty] = useState(false);
  const [pending, setPending] = useState<Pending[]>([]);
  const { busy, status, setStatus, fail, run } = useTask();

  useEffect(() => report(dirty), [dirty, report]);

  useEffect(() => {
    readFile(token, REGISTRY).then(({ text, sha }) => setRegistry({ systems: JSON.parse(text), sha }), fail);
    // Loads once; `fail` is new on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  function show(next: Draft | null) {
    setDraft(next);
    setDirty(false);
    setPending([]);
    setStatus({ text: "" });
    window.scrollTo(0, 0);
  }

  const mayLeave = () => !dirty || window.confirm("Discard your unsaved changes?");

  async function open(system: System) {
    await run("Opening…", async () => {
      const { text, sha } = await readFile(token, fileOf(system.slug));
      const parsed = parsePost(text);
      setDraft({
        isNew: false,
        system,
        tech: system.technologies.join(", "),
        frontmatter: parsed.frontmatter,
        title: parsed.fields.title,
        description: parsed.fields.description,
        body: parsed.body,
        sha,
      });
      setDirty(false);
      setPending([]);
      window.scrollTo(0, 0);
    });
  }

  function edit(change: Partial<Draft>) {
    setDraft((current) => current && { ...current, ...change });
    setDirty(true);
  }

  const editSystem = (change: Partial<System>) => draft && edit({ system: { ...draft.system, ...change } });

  /** The note's file, written so that only the lines that changed differ. */
  function source(note: Draft) {
    if (note.isNew) {
      return `---\ntitle: ${JSON.stringify(note.title || `Design Notes - ${note.system.title}`)}\ndescription: ${JSON.stringify(note.description || note.system.description)}\n---\n${note.body.replace(/\n*$/, "\n")}`;
    }
    // Only title and description live in this file; leave the post-only keys out.
    const lines = note.frontmatter.map((line) =>
      line.startsWith("title:") && parsePost(`---\n${line}\n---\n`).fields.title !== note.title
        ? `title: ${JSON.stringify(note.title)}`
        : line.startsWith("description:") && parsePost(`---\n${line}\n---\n`).fields.description !== note.description
          ? `description: ${JSON.stringify(note.description)}`
          : line,
    );
    return `---\n${lines.join("\n")}\n---\n${note.body.replace(/\n*$/, "\n")}`;
  }

  async function save() {
    if (!draft || !registry || busy) return;
    const slug = draft.system.slug.replace(/^-+|-+$/g, "");
    if (!draft.system.title.trim() || !slug) return setStatus({ text: "Add a name first.", bad: true });
    if (draft.isNew && registry.systems.some((item) => item.slug === slug)) {
      return setStatus({ text: "A design note with this address already exists.", bad: true });
    }
    const wasLive = registry.systems.find((item) => item.slug === slug)?.published ?? false;
    if (draft.system.published && !wasLive && !window.confirm(`Publish “${draft.system.title}” to the live site?`)) return;
    const system = { ...draft.system, slug, technologies: draft.tech.split(",").map((item) => item.trim()).filter(Boolean) };
    const systems = draft.isNew ? [...registry.systems, system] : registry.systems.map((item) => (item.slug === slug ? system : item));

    await run("Saving to GitHub…", async () => {
      const changes: Change[] = [
        { path: fileOf(slug), text: source(draft), expect: draft.sha },
        { path: REGISTRY, text: `${JSON.stringify(systems, null, 2)}\n`, expect: registry.sha },
        ...(await uploadChanges(pending, draft.body)),
      ];
      const result = await commit(token, changes, `Design notes: ${system.title}`);
      setRegistry({ systems, sha: result.shas[REGISTRY] });
      const parsed = parsePost(source(draft));
      setDraft({ ...draft, isNew: false, system, frontmatter: parsed.frontmatter, title: parsed.fields.title, description: parsed.fields.description, sha: result.shas[fileOf(slug)] });
      setPending([]);
      setDirty(false);
      return { text: system.published ? `Saved. ${LIVE_SOON}` : "Saved as a draft. It's hidden on the site.", commit: result.commit };
    });
  }

  async function remove() {
    if (!draft || !registry || draft.isNew) return;
    const { slug, title } = draft.system;
    if (!window.confirm(`Delete “${title}” and its writeup for good?`)) return;
    const systems = registry.systems.filter((item) => item.slug !== slug);
    await run("Deleting…", async () => {
      const result = await commit(
        token,
        [
          { path: fileOf(slug), expect: draft.sha },
          { path: REGISTRY, text: `${JSON.stringify(systems, null, 2)}\n`, expect: registry.sha },
        ],
        `Remove design notes: ${title}`,
      );
      setRegistry({ systems, sha: result.shas[REGISTRY] });
      setDraft(null);
      setDirty(false);
      return { text: `Deleted. ${LIVE_SOON}`, commit: result.commit };
    });
  }

  if (!draft) {
    return (
      <div className="cp">
        <header className="cp-head">
          <h1>Design notes</h1>
          <button type="button" className="cp-primary" disabled={!registry} onClick={() => show(blank())}>+ New design note</button>
        </header>
        <Message status={status} />
        {!registry && !status.bad && <p className="cp-note">Loading…</p>}
        <ul className="cp-list">
          {registry?.systems.map((system) => (
            <li key={system.slug}>
              <button type="button" onClick={() => open(system)}>
                <span className="cp-list-title">{system.title}</span>
                <span className="cp-list-date">{system.technologies.join(" · ")}</span>
                <span className={system.published ? "cp-badge" : "cp-badge is-draft"}>{system.published ? "Published" : "Draft"}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  const { system } = draft;

  return (
    <div
      className="cp"
      onKeyDown={(e) => {
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") { e.preventDefault(); save(); }
      }}
    >
      <div className="cp-bar">
        <header className="cp-head">
          <button type="button" className="cp-link" onClick={() => mayLeave() && show(null)}>← All design notes</button>
          <span className="cp-state">{dirty ? "Not saved" : draft.isNew ? "" : "Saved"}</span>
          <button type="button" className="cp-primary" title="Ctrl+S" disabled={busy} onClick={save}>{busy ? "Working…" : "Save"}</button>
        </header>
        <Message status={status} />
      </div>

      <fieldset disabled={busy}>
        <input
          className="cp-title"
          value={system.title}
          onChange={(e) => editSystem({ title: e.target.value, ...(draft.isNew && system.slug === slugify(system.title) ? { slug: slugify(e.target.value) } : {}) })}
          placeholder="Project name"
          aria-label="Project name"
          autoFocus={draft.isNew}
        />
        <details className="cp-settings" open>
          <summary>Settings</summary>
          <div className="cp-fields">
            <label className="cp-wide">Card description, shown in the Systems Lab list<input value={system.description} onChange={(e) => editSystem({ description: e.target.value })} /></label>
            <label className="cp-wide">Page title<input value={draft.title} onChange={(e) => edit({ title: e.target.value })} placeholder={`Design Notes - ${system.title || "…"}`} /></label>
            <label className="cp-wide">Page description<input value={draft.description} onChange={(e) => edit({ description: e.target.value })} placeholder="Same as the card if left empty" /></label>
            <label>Tech stack, separated by commas<input value={draft.tech} onChange={(e) => edit({ tech: e.target.value })} /></label>
            <label className="cp-wide">Implementation link<input type="url" value={system.repo} onChange={(e) => editSystem({ repo: e.target.value })} placeholder="https://github.com/…" /></label>
            <label>Published
              <select value={String(system.published)} onChange={(e) => editSystem({ published: e.target.value === "true" })}>
                <option value="false">false (draft, hidden)</option>
                <option value="true">true (on the site)</option>
              </select>
            </label>
            <label className="cp-wide">{draft.isNew ? "Web address" : "Web address (fixed)"}
              <span className="cp-address">
                /systems-lab/<input value={system.slug} disabled={!draft.isNew} onChange={(e) => editSystem({ slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-") })} />/
              </span>
            </label>
          </div>
        </details>

        <MarkdownEditor
          key={draft.sha ?? "new"}
          body={draft.body}
          onChange={(body) => edit({ body })}
          folder={system.slug}
          pending={pending}
          setPending={setPending}
          onError={fail}
          header={<h1 className="blog-post-title">{draft.title || system.title || "Untitled"}</h1>}
        />
        {!draft.isNew && <button type="button" className="cp-delete" onClick={remove}>Delete this design note</button>}
      </fieldset>
    </div>
  );
}
