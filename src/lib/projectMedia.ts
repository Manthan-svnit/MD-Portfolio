import { projectImageFiles } from "@/data/mediaManifest.generated";
import type { Project, ProjectImage } from "@/types";

function getShortProjectTitle(title: string): string {
  return title.includes(" – ") ? title.split(" – ", 1)[0] : title;
}

/**
 * Returns the ordered project preview images resolved strictly from the build-time
 * media manifest (zero runtime filesystem access).
 */
export function getProjectImages(project: Project): ProjectImage[] {
  const files = projectImageFiles[project.slug] ?? [];
  const total = files.length;
  if (total === 0) return [];

  const shortTitle = getShortProjectTitle(project.title);

  return files.map((file, index) => {
    const customAlt = project.imageAlts?.[index]?.trim();
    return {
      src: `/images/projects/${project.slug}/${file}`,
      alt: customAlt || `${shortTitle} preview, image ${index + 1} of ${total}`,
    };
  });
}
