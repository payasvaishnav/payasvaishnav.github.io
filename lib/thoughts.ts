import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { renderMarkdown } from "@/lib/blog";

/**
 * Everything in content/thoughts. An entry with a title is an essay and gets
 * its own page; one without is a short thought, shown in full on /thoughts.
 */
export type ThoughtEntry = {
  slug: string;
  title: string;
  /** YYYY-MM-DD, or empty. */
  date: string;
  description: string;
  /** Link to the post on X, when it was shared there too. */
  source: string;
  content: string;
};

const DIRECTORY = path.join(process.cwd(), "content", "thoughts");

export function getThoughtEntries(): ThoughtEntry[] {
  return fs
    .readdirSync(DIRECTORY)
    .filter((fileName) => fileName.endsWith(".md"))
    .map((fileName) => {
      const { data, content } = matter(fs.readFileSync(path.join(DIRECTORY, fileName), "utf8"));
      return {
        slug: fileName.replace(/\.md$/, ""),
        title: String(data.title ?? "").trim(),
        // YAML turns an unquoted date into a Date at midnight UTC.
        date: data.date instanceof Date ? data.date.toISOString().slice(0, 10) : String(data.date ?? ""),
        description: String(data.description ?? ""),
        source: String(data.source ?? ""),
        content,
        published: data.published !== false,
      };
    })
    .filter((entry) => entry.published)
    .sort((a, b) => b.date.localeCompare(a.date));
}

export function getEssays(): ThoughtEntry[] {
  return getThoughtEntries().filter((entry) => entry.title);
}

export function getEssayParams(): { slug: string }[] {
  const essays = getEssays();
  // A static export needs at least one path; "none" just renders "not found".
  return essays.length ? essays.map(({ slug }) => ({ slug })) : [{ slug: "none" }];
}

export async function getEssayBySlug(slug: string) {
  const essay = getEssays().find((entry) => entry.slug === slug);
  return essay ? { ...essay, ...(await renderMarkdown(essay.content)) } : null;
}

export function formatThoughtDate(date: string) {
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return date;
  return parsed.toLocaleDateString("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
    timeZone: "UTC",
  });
}
