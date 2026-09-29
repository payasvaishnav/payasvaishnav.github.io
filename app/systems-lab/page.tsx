import type { Metadata } from "next";
import Link from "next/link";
import SiteHeader from "@/components/site-header";
import { getAllSystems } from "@/lib/systems";

export const metadata: Metadata = {
  title: "Systems Lab",
  description:
    "Hands-on distributed-systems projects with implementation and design writeups.",
};

export default function SystemsLabPage() {
  const systems = getAllSystems();

  return (
    <main className="page">
      <SiteHeader />
      <Link href="/collection" className="back-link">← Collection</Link>
      <h2 className="collection-title">
        Systems Lab <span className="collection-count">({systems.length})</span>
      </h2>
      <p className="muted systems-intro">
        Build logs for large-scale engineering.
      </p>
      <hr className="collection-sep" aria-hidden="true" />

      <ul className="system-list">
        {systems.map((system) => (
          <li key={system.title} className="system-item">
            <div className="project-heading">
              <h3 className="project-title">{system.title}</h3>
              <span className="project-technologies">
                {system.technologies.join(" · ")}
              </span>
            </div>
            <p className="project-description">{system.description}</p>
            <div className="system-resources" aria-label={`${system.title} resources`}>
              {system.resources.map((resource) =>
                resource.href ? (
                  <a key={resource.label} href={resource.href} className="system-resource">
                    {resource.label} →
                  </a>
                ) : (
                  <span key={resource.label} className="system-resource system-resource-pending">
                    {resource.label}
                  </span>
                ),
              )}
            </div>
          </li>
        ))}
      </ul>
    </main>
  );
}
