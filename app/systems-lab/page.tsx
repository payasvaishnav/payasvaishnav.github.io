import type { Metadata } from "next";
import Link from "next/link";
import SiteHeader from "@/components/site-header";
import PostShare from "@/components/post-share";
import { getAllSystems } from "@/lib/systems";
import { pageLinks } from "@/lib/page-links";

export const metadata: Metadata = {
  title: "Systems Lab",
  description:
    "Hands-on distributed-systems projects with implementation and design writeups.",
  alternates: pageLinks("/systems-lab/"),
};

export default function SystemsLabPage() {
  const systems = getAllSystems();

  return (
    <main className="page">
      <SiteHeader />
      <h2 className="collection-title">
        Systems Lab <span className="collection-count">({systems.length})</span>
      </h2>
      <p className="muted systems-intro">
        Build logs for large-scale engineering.
      </p>
      <hr className="collection-sep" aria-hidden="true" />

      <ol className="post-list system-list" role="list">
        {systems.map((system) => (
          <li key={system.title}>
            <div className="post-item">
              <div className="post-header-line">
                <span>{system.title}</span>
              </div>
              <p className="post-description">{system.description}</p>
              <div className="system-item-footer">
                <div className="system-resources" aria-label={`${system.title} resources`}>
                  {system.resources.map((resource) =>
                    resource.href ? (
                      <Link
                        key={resource.label}
                        href={resource.href}
                        className="system-resource"
                        target={resource.href.startsWith("http") ? "_blank" : undefined}
                        rel={resource.href.startsWith("http") ? "noopener noreferrer" : undefined}
                      >
                        {resource.label} {resource.href.startsWith("http") ? "↗" : "→"}
                      </Link>
                    ) : (
                      <span key={resource.label} className="system-resource system-resource-pending">
                        {resource.label}
                      </span>
                    ),
                  )}
                </div>
              </div>
            </div>
          </li>
        ))}
      </ol>
      <PostShare
        path="/systems-lab/"
        title="Systems Lab"
        eyebrow="Systems Lab"
        noun="collection of build logs"
        description="Hands-on distributed-systems projects with implementation and design writeups."
      />
    </main>
  );
}
