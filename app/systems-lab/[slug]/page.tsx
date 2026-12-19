import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import SiteHeader from "@/components/site-header";
import PostComments from "@/components/post-comments";
import MermaidDiagram from "@/components/mermaid-diagram";
import { getAllSystems } from "@/lib/systems";
import { getSystemArticle } from "@/lib/system-articles";

type SystemArticlePageProps = { params: Promise<{ slug: string }> };

export const dynamicParams = false;
export const dynamic = "force-static";

export function generateStaticParams() {
  return getAllSystems().map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: SystemArticlePageProps): Promise<Metadata> {
  const { slug } = await params;
  const article = await getSystemArticle(slug);
  if (!article) return { title: "Project Not Found" };
  return { title: article.title, description: article.description };
}

export default async function SystemArticlePage({ params }: SystemArticlePageProps) {
  const { slug } = await params;
  const article = await getSystemArticle(slug);
  if (!article) notFound();

  return (
    <main className="page">
      <SiteHeader />
      <Link href="/systems-lab" className="back-link">← Systems Lab</Link>
      <h1 className="blog-post-title">{article.title}</h1>
      <p className="system-stack">
        <span>Tech stack:</span> {article.system.technologies.join(" · ")}
      </p>
      <hr />
      <article className="post-content system-article">
        {article.blocks.map((block, index) => block.type === "mermaid" ? (
          <MermaidDiagram key={index} source={block.content} />
        ) : (
          <div key={index} dangerouslySetInnerHTML={{ __html: block.content }} />
        ))}
      </article>
      <PostComments term={`systems-lab/${slug}`} />
    </main>
  );
}
