import { getUsableRepoUrl, getUsableUrl } from "@/lib/url";
import type { Project } from "@/types";

export type ProjectStatus = "live" | "source" | "soon";

export interface ProjectLinks {
  live: string | null;
  source: string | null;
}

/**
 * Resolves validated external links for a project, discarding placeholders and unsafe URLs.
 */
export function getProjectLinks(project: Pick<Project, "liveUrl" | "githubUrl">): ProjectLinks {
  return {
    live: getUsableUrl(project.liveUrl),
    source: getUsableRepoUrl(project.githubUrl),
  };
}

/**
 * Derives the display availability status from the project's validated links.
 */
export function getProjectStatus(project: Pick<Project, "liveUrl" | "githubUrl">): ProjectStatus {
  const { live, source } = getProjectLinks(project);
  if (live) return "live";
  if (source) return "source";
  return "soon";
}
