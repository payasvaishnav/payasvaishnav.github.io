export type SystemResource = {
  label: string;
  href?: string;
};

export type SystemProject = {
  title: string;
  description: string;
  technologies: string[];
  resources: SystemResource[];
};

const systems: SystemProject[] = [];

export function getAllSystems(): SystemProject[] {
  return systems;
}
