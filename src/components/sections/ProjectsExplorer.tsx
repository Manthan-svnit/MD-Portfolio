"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ProjectCard } from "@/components/ui/ProjectCard";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { cn } from "@/lib/utils";
import type { Project, ProjectCategory, ProjectImage } from "@/types";

type FilterOption = "All" | ProjectCategory;

const FILTER_OPTIONS: readonly FilterOption[] = ["All", "AI", "Web", "Mobile"];

export interface ProjectsExplorerProps {
  projects: Project[];
  imagesBySlug?: Record<string, ProjectImage[]>;
}

/**
 * Interactive filterable project grid for `/projects` with accessible filter chips,
 * polite live-region announcements, and reduced-motion-safe layout reflow.
 */
export function ProjectsExplorer({ projects, imagesBySlug = {} }: ProjectsExplorerProps) {
  const reducedMotion = useReducedMotion();
  const [activeFilter, setActiveFilter] = useState<FilterOption>("All");

  const counts = useMemo<Record<FilterOption, number>>(() => {
    const tally: Record<FilterOption, number> = {
      All: projects.length,
      AI: 0,
      Web: 0,
      Mobile: 0,
    };
    for (const project of projects) {
      tally[project.category] += 1;
    }
    return tally;
  }, [projects]);

  const filteredProjects = useMemo(() => {
    if (activeFilter === "All") return projects;
    return projects.filter((project) => project.category === activeFilter);
  }, [activeFilter, projects]);

  return (
    <div>
      <div
        role="group"
        aria-label="Filter projects by category"
        className="mt-8 flex flex-wrap gap-2 sm:mt-10 sm:gap-3"
      >
        {FILTER_OPTIONS.map((option) => {
          const isActive = activeFilter === option;
          return (
            <button
              key={option}
              type="button"
              aria-pressed={isActive}
              onClick={() => setActiveFilter(option)}
              className={cn(
                "font-display inline-flex min-h-11 items-center rounded-full px-3.5 py-2 text-xs tracking-wider uppercase transition-[background-color,border-color,color,box-shadow] duration-200 sm:px-4 sm:text-sm",
                isActive
                  ? "bg-[image:var(--gradient-neon)] font-semibold text-[var(--bg)] shadow-[var(--glow-sm)]"
                  : "glass glass-hover text-[var(--text-muted)] hover:text-[var(--neon)]",
              )}
            >
              {option} ({counts[option]})
            </button>
          );
        })}
      </div>

      <div aria-live="polite" className="sr-only">
        Showing {filteredProjects.length} {filteredProjects.length === 1 ? "project" : "projects"}
      </div>

      {reducedMotion ? (
        <div
          className={cn(
            "mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:gap-8",
            projects.length > 4 && "2xl:grid-cols-3",
          )}
        >
          {filteredProjects.map((project, index) => (
            <ProjectCard
              key={project.id}
              project={project}
              images={imagesBySlug[project.slug] ?? []}
              index={index}
              headingLevel="h2"
            />
          ))}
        </div>
      ) : (
        <div
          className={cn(
            "mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:gap-8",
            projects.length > 4 && "2xl:grid-cols-3",
          )}
        >
          <AnimatePresence mode="popLayout">
            {filteredProjects.map((project, index) => (
              <motion.div
                key={project.id}
                layout
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.25, ease: "easeOut" }}
                className="h-full min-w-0"
              >
                <ProjectCard
                  project={project}
                  images={imagesBySlug[project.slug] ?? []}
                  index={index}
                  headingLevel="h2"
                />
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
