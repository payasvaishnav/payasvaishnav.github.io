import registry from "@/data/systems.json";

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

// Typed here, so the build still works when the list is empty.
const systems: { slug: string; title: string; description: string; technologies: string[]; repo?: string; published?: boolean }[] = registry;

/** Every registered write-up, drafts included: only for listing the routes to build. */
export function getSystemSlugs(): string[] {
  // A static export needs at least one path; "none" just renders "not found".
  return systems.length ? systems.map((system) => system.slug) : ["none"];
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
