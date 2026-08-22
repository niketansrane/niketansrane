import { getCollection, type CollectionEntry } from "astro:content";

export type ProjectEntry = CollectionEntry<"projects">;

export async function getProjects(): Promise<ProjectEntry[]> {
  return (await getCollection("projects")).sort(
    (a, b) => b.data.order - a.data.order || a.data.title.localeCompare(b.data.title),
  );
}

export async function getFeaturedProjects(): Promise<ProjectEntry[]> {
  return (await getProjects()).filter((project) => project.data.featured);
}

export function projectUrl(project: ProjectEntry): string {
  return `/projects/${project.data.slug}/`;
}
