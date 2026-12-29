import type { Metadata } from "next";
import { CalendarDays, Clock3 } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getAllPostSlugs, getAllPosts, getPostBySlug, getSuggestedPost } from "@/lib/blog";
import { socialMetadata } from "@/lib/og-card";
import SiteHeader from "@/components/site-header";
import PostShare from "@/components/post-share";
import PostComments from "@/components/post-comments";
import SuggestedPost from "@/components/suggested-post";
import TableOfContents from "@/components/table-of-contents";
import MobileToc from "@/components/mobile-toc";
import { MarkRead } from "@/components/read-tracker";
import ReadingControls from "@/components/reading/reading-controls";
import CodeCopyButtons from "@/components/code-copy-buttons";
import { pageLinks } from "@/lib/page-links";

type BlogPostPageProps = {
  params: Promise<{
    slug: string;
  }>;
};

export const dynamicParams = false;
export const dynamic = "force-static";

export async function generateStaticParams(): Promise<{ slug: string }[]> {
  return getAllPostSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: BlogPostPageProps): Promise<Metadata> {
  const { slug } = await params;
  const matchingPost = getAllPosts().find((post) => post.slug === slug);

  if (!matchingPost) {
    return {
      title: "Post Not Found",
    };
  }

  return {
    title: matchingPost.title,
    description: matchingPost.description || matchingPost.title,
    ...socialMetadata(`/library/${slug}/og.png`),
    alternates: pageLinks(`/library/${slug}/`),
  };
}

function formatDate(date: string) {
  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return date;
  }

  const day = String(parsedDate.getDate()).padStart(2, "0");
  const month = String(parsedDate.getMonth() + 1).padStart(2, "0");
  const year = parsedDate.getFullYear();
  return `${day}/${month}/${year}`;
}

export default async function BlogPostPage({ params }: BlogPostPageProps) {
  const { slug } = await params;
  const post = await getPostBySlug(slug).catch(() => null);

  if (!post || !post.published) {
    notFound();
  }

  const suggested = getSuggestedPost(post.slug);
  const showToc = post.toc.length >= 3;

  return (
    <main className="page">
      <CodeCopyButtons />
      <MarkRead slug={post.slug} />
      <SiteHeader />
      <h1 className="blog-post-title">{post.title}</h1>
      <div className="muted post-meta-line" aria-label="Post date and reading time">
        <span className="post-meta-item">
          <CalendarDays size={16} aria-hidden="true" />
          {formatDate(post.date)}
        </span>
        <span className="post-meta-item" aria-hidden="true">
          •
        </span>
        <span className="post-meta-item">
          <Clock3 size={16} aria-hidden="true" />
          {post.readingTimeMinutes} min read
        </span>
      </div>
      <div className="post-author">
        <Image
          className="post-author-image"
          src="/profile.jpg"
          alt="Payas Vaishnav"
          width={40}
          height={40}
        />
        <Link href="/" className="post-author-link">
          Payas Vaishnav
        </Link>
        <ReadingControls />
      </div>
      <hr />
      {showToc && <MobileToc items={post.toc} />}
      <div className={showToc ? "post-layout has-toc" : "post-layout"}>
        <article
          className="post-content"
          dangerouslySetInnerHTML={{ __html: post.contentHtml }}
        />
        {showToc && (
          <aside className="post-toc">
            <TableOfContents items={post.toc} />
          </aside>
        )}
      </div>
      <PostShare path={`/library/${post.slug}/`} title={post.title}
        eyebrow="Library"
        noun="write-up"
        description={post.description}
      />
      <PostComments term={`library/${post.slug}`} />
      <SuggestedPost post={suggested} />
    </main>
  );
}
