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

const systems: SystemProject[] = [
  {
    slug: "distributed-rate-limiter",
    title: "Distributed Rate Limiter",
    description: "An exact Redis-backed rolling quota, explored through concurrency, timeout, eviction, and recovery experiments.",
    technologies: ["Python", "FastAPI", "Redis", "Docker Compose"],
    resources: [
      {
        label: "Writeup",
        href: "/systems-lab/distributed-rate-limiter",
      },
      {
        label: "Implementation",
        href: "https://github.com/payasvaishnav/syslab-distributed-rate-limiter",
      },
    ],
  },
];

export function getAllSystems(): SystemProject[] {
  return systems;
}
