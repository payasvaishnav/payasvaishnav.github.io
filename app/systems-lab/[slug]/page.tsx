import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { socialMetadata } from "@/lib/og-card";
import SiteHeader from "@/components/site-header";
import PostComments from "@/components/post-comments";
import PostShare from "@/components/post-share";
import TableOfContents from "@/components/table-of-contents";
import MobileToc from "@/components/mobile-toc";
import ReadingControls from "@/components/reading/reading-controls";
import CodeCopyButtons from "@/components/code-copy-buttons";
import MermaidDiagram from "@/components/mermaid-diagram";
import { getSystemSlugs } from "@/lib/systems";
import { getSystemArticle } from "@/lib/system-articles";
import { pageLinks } from "@/lib/page-links";

type SystemArticlePageProps = { params: Promise<{ slug: string }> };

export const dynamicParams = false;
export const dynamic = "force-static";

export function generateStaticParams() {
  return getSystemSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: SystemArticlePageProps): Promise<Metadata> {
  const { slug } = await params;
  const article = await getSystemArticle(slug);
  if (!article) return { title: "Project Not Found" };
  return {
    title: article.title,
    description: article.description,
    ...socialMetadata(`/systems-lab/${slug}/og.png`),
    alternates: pageLinks(`/systems-lab/${slug}/`),
  };
}

export default async function SystemArticlePage({ params }: SystemArticlePageProps) {
  const { slug } = await params;
  const article = await getSystemArticle(slug);
  if (!article) notFound();

  return (
    <main className="page">
      <CodeCopyButtons />
      <SiteHeader />
      <Link href="/systems-lab" className="back-link">← Systems Lab</Link>
      <h1 className="blog-post-title">{article.title}</h1>
      <p className="system-stack">
        <span>Tech stack:</span> {article.system.technologies.join(" · ")}
      </p>
      <div className="post-author">
        <ReadingControls />
      </div>
      <hr />
      {article.toc.length >= 3 && <MobileToc items={article.toc} />}
      <div className={article.toc.length >= 3 ? "post-layout has-toc" : "post-layout"}>
        <article className="post-content system-article">
          {article.blocks.map((block, index) => block.type === "mermaid" ? (
            <MermaidDiagram key={index} source={block.content} caption={block.caption} />
          ) : (
            <div key={index} dangerouslySetInnerHTML={{ __html: block.content }} />
          ))}
        </article>
        {article.toc.length >= 3 && (
          <aside className="post-toc">
            <TableOfContents items={article.toc} />
          </aside>
        )}
      </div>
      <PostShare path={`/systems-lab/${slug}/`} title={article.title}
        eyebrow="Systems Lab"
        noun="design write-up"
        description={article.description}
      />
      <PostComments term={`systems-lab/${slug}`} />
    </main>
  );
}
