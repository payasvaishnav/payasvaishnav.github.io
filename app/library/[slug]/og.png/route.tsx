import { getAllPosts } from "@/lib/blog";
import { cardDate, renderCard } from "@/lib/og-card";

export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return getAllPosts().map(({ slug }) => ({ slug }));
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  const post = getAllPosts().find((candidate) => candidate.slug === slug);
  const date = post ? cardDate(post.date) : "";

  return renderCard({
    eyebrow: date ? `Library · ${date}` : "Library",
    title: post?.title ?? "Payas Vaishnav",
  });
}
