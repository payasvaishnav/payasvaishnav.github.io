import projects from "@/data/projects.json";

export type Project = {
  title: string;
  description: string;
  href: string;
  external?: boolean;
  technologies: string[];
  label?: string;
};

export function getAllProjects(): Project[] {
  return projects;
}
