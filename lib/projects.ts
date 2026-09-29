export type Project = {
  title: string;
  description: string;
  href: string;
  external?: boolean;
  technologies: string[];
  label?: string;
};

const projects: Project[] = [
  {
    title: "Systems Lab",
    description: "Hands-on explorations of distributed systems, with implementations and accompanying design notes.",
    href: "/systems-lab",
    technologies: ["Systems Engineering"],
    label: "Practical Engineering",
  },
  {
    title: "Network Packet Processing Suite",
    description: "A high-performance network instrumentation and packet-processing system.",
    href: "https://payasvaishnav.github.io/Network-Packet-Processing-Suite/",
    external: true,
    technologies: ["C++", "Kafka", "Docker"],
  },
];

export function getAllProjects(): Project[] {
  return projects;
}
