import { getAllPosts } from "@/lib/blog";
import { getEssays } from "@/lib/thoughts";

export const dynamic = "force-static";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://payasvaishnav.xyz";

function escapeXml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export function GET() {
  const posts = [
    ...getAllPosts().map((post) => ({ ...post, section: "library" })),
    ...getEssays().map((essay) => ({ ...essay, section: "thoughts" })),
  ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const items = posts
    .map((post) => {
      const url = `${SITE_URL}/${post.section}/${post.slug}/`;
      const parsed = new Date(post.date);
      const pubDate = Number.isNaN(parsed.getTime())
        ? ""
        : `\n      <pubDate>${parsed.toUTCString()}</pubDate>`;
      return `    <item>
      <title>${escapeXml(post.title)}</title>
      <link>${url}</link>
      <guid isPermaLink="true">${url}</guid>${pubDate}
      <description>${escapeXml(post.description || post.title)}</description>
    </item>`;
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Payas Vaishnav</title>
    <link>${SITE_URL}/</link>
    <description>Articles, write-ups, and project notes from Payas Vaishnav.</description>
    <language>en</language>
    <atom:link href="${SITE_URL}/feed.xml" rel="self" type="application/rss+xml" />
${items}
  </channel>
</rss>
`;

  return new Response(xml, {
    headers: { "Content-Type": "application/rss+xml; charset=utf-8" },
  });
}
