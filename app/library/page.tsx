import type { Metadata } from "next";
import Link from "next/link";
import { getAllPosts } from "@/lib/blog";
import { ReadDot } from "@/components/read-tracker";
import NewBadge from "@/components/new-badge";
import SiteHeader from "@/components/site-header";
import { pageLinks } from "@/lib/page-links";

export const metadata: Metadata = {
  title: "Library",
  description: "Articles on engineering, ideas, and experiences by Payas Vaishnav.",
  alternates: pageLinks("/library/"),
};

function formatDate(date: string) {
  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return date;
  }

  return parsedDate.toLocaleDateString("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
  });
}


export default function BlogsPage() {
  const posts = getAllPosts();

  return (
    <main className="page">
      <SiteHeader />
      <h2 className="collection-title">
        Library <span className="collection-count">({posts.length})</span>
      </h2>
      <p className="muted">Longer reads on engineering, ideas, and my experiences.</p>
      <hr className="collection-sep" aria-hidden="true" />

      {posts.length === 0 ? (
        <p className="muted">Will be added soon :)</p>
      ) : (
        <ul className="post-list">
          {posts.map((post) => (
            <li key={post.slug}>
              <div className="post-item">
                <div className="post-header-line">
                  {post.date && <span className="post-date">{formatDate(post.date)} —</span>}
                  <Link className="post-title" href={`/library/${post.slug}`}>
                    {post.title}
                  </Link>
                  <NewBadge date={post.date} />
                  <ReadDot slug={post.slug} />
                  {/* Removed post.type tag display per request */}
                </div>
                {post.description && (
                  <p className="post-description">{post.description}</p>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
