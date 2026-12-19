import Link from "next/link";
import type { BlogPostMeta } from "@/lib/blog";

export default function SuggestedPost({ post }: { post: BlogPostMeta | null }) {
  if (!post) return null;

  return (
    <aside className="post-suggested" aria-label="Suggested post">
      <p className="post-suggested-label">Read next</p>
      <Link href={`/library/${post.slug}`} className="post-suggested-title">
        {post.title}
      </Link>
      {post.description && <p className="muted">{post.description}</p>}
    </aside>
  );
}
