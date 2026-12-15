import type { MetadataRoute } from "next";
import { getAllPosts } from "@/lib/blog";
import { getAllSystems } from "@/lib/systems";

export const dynamic = "force-static";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://payasvaishnav.github.io";

export default function sitemap(): MetadataRoute.Sitemap {
  const staticPages = ["", "/library", "/collection", "/systems-lab", "/support", "/policies"].map(
    (p) => ({ url: `${SITE_URL}${p}/`.replace(/^(.*)\/\/$/, "$1/") }),
  );
  const posts = getAllPosts().map((post) => ({
    url: `${SITE_URL}/library/${post.slug}/`,
    lastModified: post.date ? new Date(post.date) : undefined,
  }));
  const systems = getAllSystems().map(({ slug }) => ({ url: `${SITE_URL}/systems-lab/${slug}/` }));
  return [...staticPages, ...posts, ...systems];
}
