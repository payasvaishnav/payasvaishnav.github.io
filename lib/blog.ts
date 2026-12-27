import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { remark } from "remark";
import html from "remark-html";
import gfm from "remark-gfm";
import { addHeadingIds, type TocItem } from "@/lib/headings";

export type BlogPostMeta = {
  slug: string;
  title: string;
  date: string;
  published: boolean;
  type?: "Original" | "Curated";
  description?: string;
  tags: string[];
};

export type BlogPost = BlogPostMeta & {
  contentHtml: string;
  readingTimeMinutes: number;
  toc: TocItem[];
};

const CONTENT_DIRECTORY = path.join(process.cwd(), "content");

function parseTags(value: unknown): string[] {
  return Array.isArray(value) ? value.map((tag) => String(tag).toLowerCase()) : [];
}

function getMarkdownBySlug(slug: string): string {
  const fullPath = path.join(CONTENT_DIRECTORY, `${slug}.md`);
  return fs.readFileSync(fullPath, "utf8");
}

export function getAllPosts(): BlogPostMeta[] {
  const fileNames = fs.readdirSync(CONTENT_DIRECTORY);

  const posts = fileNames
    .filter((fileName) => fileName.endsWith(".md"))
    .map((fileName) => {
      const slug = fileName.replace(/\.md$/, "");
      const markdown = getMarkdownBySlug(slug);
      const { data } = matter(markdown);

      return {
        slug,
        title: String(data.title ?? slug),
        date: String(data.date ?? ""),
        published: data.published !== false,
        type: data.type ?? "Original",
        description: String(data.description ?? ""),
        tags: parseTags(data.tags),
      };
    })
    .filter((post) => post.published)
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  return posts;
}

export function getAllPostSlugs(): string[] {
  const fileNames = fs.readdirSync(CONTENT_DIRECTORY);

  return fileNames
    .filter((fileName) => fileName.endsWith(".md"))
    .map((fileName) => fileName.replace(/\.md$/, ""));
}

/** Images load only as the reader gets near them. */
export function lazyImages(html: string) {
  return html.replace(/<img /g, '<img loading="lazy" decoding="async" ');
}

/** Markdown to HTML, with heading ids, a table of contents, and a reading time. */
export async function renderMarkdown(content: string) {
  const processed = await remark().use(gfm).use(html).process(content);
  // Add target and rel attributes to external links so they open in a new tab.
  // We only modify anchors without an existing `target` attribute and
  // whose `href` is protocol-relative or starts with http/https.
  let contentHtml = processed.toString();
  contentHtml = contentHtml.replace(/<a([^>]*?)href="((?:https?:)?\/\/[^"\s]+)"(?![^>]*\btarget=)([^>]*)>/g, '<a$1href="$2"$3 target="_blank" rel="noopener noreferrer">');
  contentHtml = lazyImages(contentHtml);
  const headings = addHeadingIds(contentHtml);
  contentHtml = headings.html;
  const wordCount = content.trim().split(/\s+/).filter(Boolean).length;
  const readingTimeMinutes = Math.max(1, Math.round(wordCount / 200));

  return { contentHtml, readingTimeMinutes, toc: headings.toc };
}

export async function getPostBySlug(slug: string): Promise<BlogPost> {
  const markdown = getMarkdownBySlug(slug);
  const { data, content } = matter(markdown);

  return {
    slug,
    title: String(data.title ?? slug),
    date: String(data.date ?? ""),
    published: data.published !== false,
    type: data.type ?? "Original",
    description: String(data.description ?? ""),
    tags: parseTags(data.tags),
    ...(await renderMarkdown(content)),
  };
}

/**
 * One post to read next: the one sharing the most tags with this post (newest
 * wins ties). Falls back to the newest other post when nothing is tagged alike.
 */
export function getSuggestedPost(slug: string): BlogPostMeta | null {
  const others = getAllPosts().filter((post) => post.slug !== slug);
  const current = getAllPosts().find((post) => post.slug === slug);
  if (others.length === 0) return null;

  const shared = (post: BlogPostMeta) =>
    current ? post.tags.filter((tag) => current.tags.includes(tag)).length : 0;

  // `others` is already newest-first, and sort() is stable, so ties keep that order.
  return [...others].sort((a, b) => shared(b) - shared(a))[0];
}
