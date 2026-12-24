"use client";

import { Message, type SectionProps } from "./shared";
import { useJson } from "./use-json";

type Project = { title: string; description: string; href: string; external?: boolean; technologies: string[]; label?: string };

export default function Projects({ token, setDirty }: SectionProps) {
  const { value: projects, change, save, dirty, busy, status } = useJson<Project[]>(token, "data/projects.json", setDirty);

  const set = (index: number, next: Partial<Project>) =>
    change(projects!.map((project, at) => (at === index ? { ...project, ...next } : project)));

  function move(index: number, by: number) {
    const next = [...projects!];
    [next[index], next[index + by]] = [next[index + by], next[index]];
    change(next);
  }

  const complete = projects?.every((project) => project.title.trim() && project.href.trim());

  return (
    <div className="cp">
      <div className="cp-bar">
        <header className="cp-head">
          <h1>Projects</h1>
          <button type="button" disabled={!projects} onClick={() => change([...projects!, { title: "", description: "", href: "", external: true, technologies: [] }])}>+ Add project</button>
          <button type="button" className="cp-primary" disabled={!dirty || busy || !complete} onClick={() => save("Update projects", projects!.map((project) => ({ ...project, technologies: project.technologies.map((item) => item.trim()).filter(Boolean) })))}>Save</button>
        </header>
        <Message status={status} />
        {dirty && !complete && <p className="cp-note">Every project needs a name and a link.</p>}
      </div>
      {!projects && !status.bad && <p className="cp-note">Loading…</p>}
      <fieldset disabled={busy}>
        {projects?.map((project, index) => (
          <div className="cp-card cp-fields" key={index}>
            <label className="cp-half">Name<input value={project.title} onChange={(e) => set(index, { title: e.target.value })} /></label>
            <label className="cp-half">Link<input value={project.href} onChange={(e) => set(index, { href: e.target.value, external: /^https?:/.test(e.target.value) })} placeholder="https://… or /systems-lab" /></label>
            <label className="cp-wide">Description<input value={project.description} onChange={(e) => set(index, { description: e.target.value })} /></label>
            {/* Commas are kept while typing; spaces around them are trimmed by the split. */}
            <label className="cp-half">Tech, separated by commas<input value={project.technologies.join(",")} onChange={(e) => set(index, { technologies: e.target.value.split(",") })} /></label>
            <label className="cp-half">Label (shown instead of the tech)<input value={project.label ?? ""} onChange={(e) => set(index, { label: e.target.value || undefined })} /></label>
            <div className="cp-wide cp-row">
              <button type="button" disabled={index === 0} onClick={() => move(index, -1)}>Move up</button>
              <button type="button" disabled={index === projects.length - 1} onClick={() => move(index, 1)}>Move down</button>
              <button type="button" className="cp-delete" onClick={() => window.confirm(`Remove “${project.title || "this project"}”?`) && change(projects.filter((_, at) => at !== index))}>Remove</button>
            </div>
          </div>
        ))}
      </fieldset>
    </div>
  );
}
