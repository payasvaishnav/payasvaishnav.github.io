import type { MetadataRoute } from "next";
import { getAllPosts } from "@/lib/blog";
import { getEssays } from "@/lib/thoughts";
import { getAllSystems } from "@/lib/systems";
import { GAMES } from "@/lib/games";

export const dynamic = "force-static";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://payasvaishnav.xyz";

export default function sitemap(): MetadataRoute.Sitemap {
  const staticPages = ["", "/library", "/thoughts", "/collection", "/systems-lab", "/fun", "/support", "/policies"].map(
    (p) => ({ url: `${SITE_URL}${p}/`.replace(/^(.*)\/\/$/, "$1/") }),
  );
  const posts = getAllPosts().map((post) => ({
    url: `${SITE_URL}/library/${post.slug}/`,
    lastModified: post.date ? new Date(post.date) : undefined,
  }));
  const systems = getAllSystems().map(({ slug }) => ({ url: `${SITE_URL}/systems-lab/${slug}/` }));
  const essays = getEssays().map((essay) => ({
    url: `${SITE_URL}/thoughts/${essay.slug}/`,
    lastModified: essay.date ? new Date(essay.date) : undefined,
  }));
  const games = GAMES.map(({ slug }) => ({ url: `${SITE_URL}/fun/${slug}/` }));
  return [...staticPages, ...posts, ...systems, ...essays, ...games];
}
