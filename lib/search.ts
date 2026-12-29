import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { getAllPosts } from "@/lib/blog";
import { getEssays } from "@/lib/thoughts";
import { getAllSystems } from "@/lib/systems";
import { GAMES } from "@/lib/games";

export type SearchEntry = {
  title: string;
  description: string;
  url: string;
  section: "Library" | "Systems Lab" | "Thoughts" | "Play";
  headings: string[];
};

/** h2/h3 titles straight from the markdown, skipping fenced code blocks. */
function extractHeadings(markdown: string): string[] {
  const headings: string[] = [];
  let inFence = false;

  for (const line of markdown.split(/\r?\n/)) {
    if (/^\s*(```|~~~)/.test(line)) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;
    const match = /^#{2,3}\s+(.+?)\s*#*\s*$/.exec(line);
    if (match) headings.push(match[1].replace(/[`*_]/g, ""));
  }
  return headings;
}

function readHeadings(...segments: string[]): string[] {
  const file = path.join(process.cwd(), "content", ...segments);
  const { content } = matter(fs.readFileSync(file, "utf8"));
  return extractHeadings(content);
}

export function getSearchEntries(): SearchEntry[] {
  const posts: SearchEntry[] = getAllPosts().map((post) => ({
    title: post.title,
    description: post.description ?? "",
    url: `/library/${post.slug}/`,
    section: "Library",
    headings: readHeadings(`${post.slug}.md`),
  }));

  const systems: SearchEntry[] = getAllSystems().map((system) => ({
    title: system.title,
    description: system.description,
    url: `/systems-lab/${system.slug}/`,
    section: "Systems Lab",
    headings: readHeadings("systems-lab", `${system.slug}.md`),
  }));

  const essays: SearchEntry[] = getEssays().map((essay) => ({
    title: essay.title,
    description: essay.description,
    url: `/thoughts/${essay.slug}/`,
    section: "Thoughts",
    headings: readHeadings("thoughts", `${essay.slug}.md`),
  }));

  const games: SearchEntry[] = GAMES.map((game) => ({
    title: game.title,
    description: game.blurb,
    url: `/fun/${game.slug}/`,
    section: "Play",
    headings: [],
  }));

  return [...posts, ...systems, ...essays, ...games];
}
