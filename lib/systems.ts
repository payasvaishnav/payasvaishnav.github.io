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
  {
    slug: "webhook-delivery-system",
    title: "Webhook Delivery System",
    description: "At-least-once webhook delivery on Go and PostgreSQL, with a lease-based queue, HMAC signing and backoff retries.",
    technologies: ["Go", "PostgreSQL", "Docker"],
    resources: [
      {
        label: "Writeup",
        href: "/systems-lab/webhook-delivery-system",
      },
      {
        label: "Implementation",
        href: "https://github.com/payasvaishnav/syslab-webhook-delivery-system",
      },
    ],
  },
];

export function getAllSystems(): SystemProject[] {
  return systems;
}
