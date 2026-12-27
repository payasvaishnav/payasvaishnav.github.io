import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { remark } from "remark";
import gfm from "remark-gfm";
import html from "remark-html";
import { lazyImages } from "@/lib/blog";
import { addHeadingIds, type TocItem } from "@/lib/headings";
import { getAllSystems } from "@/lib/systems";

export type ArticleBlock = {
  type: "html" | "mermaid";
  content: string;
  caption?: string;
};

export async function getSystemArticle(slug: string) {
  // Only registered projects can resolve files, including during development.
  const system = getAllSystems().find((project) => project.slug === slug);
  if (!system) return null;

  const markdown = fs.readFileSync(
    path.join(process.cwd(), "content", "systems-lab", `${slug}.md`),
    "utf8",
  );
  const { data, content } = matter(markdown);
  const processor = remark().use(gfm).use(html);
  const tree = processor.parse(content);
  const blocks: ArticleBlock[] = [];
  let pending: typeof tree.children = [];

  function flushHtml() {
    if (pending.length === 0) return;
    const section: typeof tree = { type: "root", children: pending };
    blocks.push({ type: "html", content: lazyImages(processor.stringify(section)) });
    pending = [];
  }

  for (const node of tree.children) {
    if (node.type === "code" && node.lang === "mermaid") {
      flushHtml();
      // The text after ```mermaid on the same line is the caption.
      blocks.push({ type: "mermaid", content: node.value, caption: node.meta ?? undefined });
    } else {
      pending.push(node);
    }
  }
  flushHtml();

  // Heading ids must be unique across every block of the page.
  const usedIds = new Set<string>();
  const toc: TocItem[] = [];
  for (const block of blocks) {
    if (block.type !== "html") continue;
    const result = addHeadingIds(block.content, usedIds);
    block.content = result.html;
    toc.push(...result.toc);
  }

  return {
    title: String(data.title ?? system.title),
    description: String(data.description ?? system.description),
    readingTimeMinutes: Math.max(1, Math.round(content.split(/\s+/).filter(Boolean).length / 200)),
    blocks,
    toc,
    system,
  };
}
