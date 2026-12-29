import type { Metadata } from "next";
import { CalendarDays, Clock3 } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { formatThoughtDate, getEssayBySlug, getEssayParams, getEssays } from "@/lib/thoughts";
import { socialMetadata } from "@/lib/og-card";
import SiteHeader from "@/components/site-header";
import PostShare from "@/components/post-share";
import PostComments from "@/components/post-comments";
import TableOfContents from "@/components/table-of-contents";
import MobileToc from "@/components/mobile-toc";
import { MarkRead } from "@/components/read-tracker";
import ReadingControls from "@/components/reading/reading-controls";
import CodeCopyButtons from "@/components/code-copy-buttons";
import { pageLinks } from "@/lib/page-links";

type EssayPageProps = { params: Promise<{ slug: string }> };

export const dynamicParams = false;
export const dynamic = "force-static";

export function generateStaticParams() {
  return getEssayParams();
}

export async function generateMetadata({ params }: EssayPageProps): Promise<Metadata> {
  const { slug } = await params;
  const essay = getEssays().find((entry) => entry.slug === slug);
  if (!essay) return { title: "Post Not Found" };

  return {
    title: essay.title,
    description: essay.description || essay.title,
    ...socialMetadata(`/thoughts/${slug}/og.png`),
    alternates: pageLinks(`/thoughts/${slug}/`),
  };
}

export default async function EssayPage({ params }: EssayPageProps) {
  const { slug } = await params;
  const essay = await getEssayBySlug(slug);
  if (!essay) notFound();

  const showToc = essay.toc.length >= 3;

  return (
    <main className="page">
      <CodeCopyButtons />
      <MarkRead slug={`thoughts/${slug}`} />
      <SiteHeader />
      <Link href="/thoughts" className="back-link">← Thoughts</Link>
      <h1 className="blog-post-title">{essay.title}</h1>
      <div className="muted post-meta-line" aria-label="Post date and reading time">
        {essay.date && (
          <>
            <span className="post-meta-item">
              <CalendarDays size={16} aria-hidden="true" />
              {formatThoughtDate(essay.date)}
            </span>
            <span className="post-meta-item" aria-hidden="true">•</span>
          </>
        )}
        <span className="post-meta-item">
          <Clock3 size={16} aria-hidden="true" />
          {essay.readingTimeMinutes} min read
        </span>
      </div>
      <div className="post-author">
        <ReadingControls />
      </div>
      <hr />
      {showToc && <MobileToc items={essay.toc} />}
      <div className={showToc ? "post-layout has-toc" : "post-layout"}>
        <article
          className="post-content"
          dangerouslySetInnerHTML={{ __html: essay.contentHtml }}
        />
        {showToc && (
          <aside className="post-toc">
            <TableOfContents items={essay.toc} />
          </aside>
        )}
      </div>
      <PostShare
        path={`/thoughts/${slug}/`}
        title={essay.title}
        eyebrow="Thoughts"
        noun="essay"
        description={essay.description}
      />
      <PostComments term={`thoughts/${slug}`} />
    </main>
  );
}
