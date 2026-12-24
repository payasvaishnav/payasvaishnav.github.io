"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { remark } from "remark";
import gfm from "remark-gfm";
import html from "remark-html";
import MermaidDiagram from "@/components/mermaid-diagram";
import { prepareFile } from "./files";
import { toBase64, type Change } from "./github";

export type Pending = { path: string; blob: Blob; url: string };

/** Changes that upload the pending files the text still links to. */
export async function uploadChanges(pending: Pending[], text: string): Promise<Change[]> {
  return Promise.all(
    pending
      .filter((file) => text.includes(file.path.slice("public".length)))
      .map(async (file) => ({ path: file.path, base64: await toBase64(file.blob) })),
  );
}

async function render(markdown: string) {
  return (await remark().use(gfm).use(html).process(markdown)).toString();
}

function Preview({ header, body, pending }: { header: ReactNode; body: string; pending: Pending[] }) {
  const [blocks, setBlocks] = useState<{ diagram: boolean; content: string; caption?: string }[]>([]);

  useEffect(() => {
    let stale = false;
    // Diagrams are drawn separately, as on the site.
    const parts = body.split(/^```mermaid[ \t]*(.*)\n([\s\S]*?)^```[ \t]*$/m);
    Promise.all(
      parts.map(async (part, index) => {
        if (index % 3 === 1) return null;
        if (index % 3 === 2) return { diagram: true, content: part, caption: parts[index - 1] || undefined };
        let out = await render(part);
        // Files not uploaded yet are shown from this computer.
        for (const file of pending) out = out.replaceAll(`"/${file.path.slice("public/".length)}"`, `"${file.url}"`);
        return { diagram: false, content: out };
      }),
    ).then((result) => !stale && setBlocks(result.filter((block) => block !== null)));
    return () => {
      stale = true;
    };
  }, [body, pending]);

  return (
    <div className="cp-preview">
      {header}
      <hr />
      <article className="post-content">
        {!body.trim() && <p>Nothing written yet.</p>}
        {blocks.map((block, index) =>
          block.diagram ? (
            <MermaidDiagram key={index} source={block.content} caption={block.caption} />
          ) : (
            <div key={index} dangerouslySetInnerHTML={{ __html: block.content }} />
          ),
        )}
      </article>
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

type Props = {
  body: string;
  onChange: (body: string) => void;
  /** Folder under public/uploads for added files; empty until the page has an address. */
  folder: string;
  pending: Pending[];
  setPending: (update: (current: Pending[]) => Pending[]) => void;
  onError: (error: unknown) => void;
  header: ReactNode;
};

export default function MarkdownEditor({ body, onChange, folder, pending, setPending, onError, header }: Props) {
  const [view, setView] = useState<"write" | "split" | "preview">("write");
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const words = body.split(/\s+/).filter(Boolean).length;

  // Types into the textarea the way a keyboard would, so Ctrl+Z still works.
  function insert(text: string) {
    const area = bodyRef.current!;
    area.focus();
    if (!document.execCommand("insertText", false, text)) {
      area.setRangeText(text, area.selectionStart, area.selectionEnd, "end");
      onChange(area.value);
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
    if (!folder) return onError(new Error("Give it a title before adding images."));
    setView((current) => (current === "preview" ? "write" : current));
    for (const file of files) {
      try {
        const { blob, name, isImage } = await prepareFile(file);
        const path = `public/uploads/${folder}/${name}`;
        setPending((current) => [...current, { path, blob, url: URL.createObjectURL(blob) }]);
        insert(`${isImage ? "!" : ""}[${file.name.replace(/\.[^.]+$/, "")}](/uploads/${folder}/${name})\n`);
      } catch (error) {
        onError(error);
      }
    }
  }

  return (
    <>
        <div className="cp-tabs">
          {([["write", "Write"], ["split", "Side by side"], ["preview", "Preview"]] as const).map(([key, label]) => (
            <button key={key} type="button" className={key === "split" ? "cp-split-tab" : undefined} aria-pressed={view === key} onClick={() => setView(key)}>{label}</button>
          ))}
          <span className="cp-count">{words} words · {Math.max(1, Math.round(words / 200))} min read</span>
        </div>

        <div className={view === "split" ? "cp-panes is-split" : "cp-panes"}>
          <div hidden={view === "preview"}>
            <div className="cp-toolbar">
              {TOOLS.map((tool) => (
                <button key={tool.label} type="button" title={tool.title} onClick={() => format(tool)}>{tool.label}</button>
              ))}
              <button type="button" className="cp-image" onClick={() => fileRef.current?.click()}>Add image or file</button>
              <input ref={fileRef} type="file" multiple hidden onChange={(e) => { addFiles([...(e.target.files ?? [])]); e.target.value = ""; }} />
            </div>
            <textarea
              ref={bodyRef}
              value={body}
              aria-label="Body in Markdown"
              placeholder="Start writing… You can paste or drop images straight in."
              onChange={(e) => onChange(e.target.value)}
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
          {view !== "write" && <Preview header={header} body={body} pending={pending} />}
        </div>
    </>
  );
}
