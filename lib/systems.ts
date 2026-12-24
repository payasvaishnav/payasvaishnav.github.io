import systems from "@/data/systems.json";

export type SystemResource = {
  label: string;
  href?: string;
};

export type SystemProject = {
  slug: string;
  title: string;
  description: string;
  technologies: string[];
  resources: SystemResource[];
};

/** Every registered write-up, drafts included: only for listing the routes to build. */
export function getSystemSlugs(): string[] {
  return systems.map((system) => system.slug);
}

export function getAllSystems(): SystemProject[] {
  return systems
    .filter((system) => system.published !== false)
    .map(({ slug, title, description, technologies, repo }) => ({
      slug,
      title,
      description,
      technologies,
      resources: [
        { label: "Writeup", href: `/systems-lab/${slug}` },
        ...(repo ? [{ label: "Implementation", href: repo }] : []),
      ],
    }));
}
