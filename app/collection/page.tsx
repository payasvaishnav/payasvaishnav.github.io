import type { Metadata } from "next";
import Link from "next/link";
import SiteHeader from "@/components/site-header";
import { getAllProjects } from "@/lib/projects";
import { pageLinks } from "@/lib/page-links";

export const metadata: Metadata = {
  title: "Collection",
  description: "A collection of projects and systems built by Payas Vaishnav.",
  alternates: pageLinks("/collection/"),
};

export default function CollectionPage() {
  const projects = getAllProjects();

  return (
    <main className="page">
      <SiteHeader />
      <h2 className="collection-title">
        Collection <span className="collection-count">({projects.length})</span>
      </h2>
      <p className="muted">A collection of cool things I&apos;ve built.</p>
      <hr className="collection-sep" aria-hidden="true" />

      {projects.length === 0 ? (
        <p className="muted">Projects will be added soon :)</p>
      ) : (
        <ul className="card-list" role="list">
          {projects.map((project) => (
            <li key={project.title} className="card">
              <div className="card-text">
                <p>
                  {/* Stretched over the whole card in CSS. */}
                  <Link
                    href={project.href}
                    className="card-title"
                    target={project.external ? "_blank" : undefined}
                    rel={project.external ? "noopener noreferrer" : undefined}
                  >
                    {project.title}
                  </Link>
                </p>
                <p>{project.description}</p>
              </div>
              <div className="card-foot">
                <span>{project.label ?? project.technologies.join(" / ")}</span>
                <span aria-hidden="true">{project.external ? "Visit ↗" : "Open →"}</span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
