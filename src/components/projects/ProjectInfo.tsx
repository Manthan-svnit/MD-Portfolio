"use client";

import { Check, ChevronDown, ExternalLink, Trophy } from "lucide-react";
import { ProjectStatusPill } from "@/components/projects/ProjectStatusPill";
import { GithubIcon } from "@/components/ui/icons";
import { NeonButton } from "@/components/ui/NeonButton";
import { TechChip } from "@/components/ui/TechChip";
import { getProjectLinks, getProjectStatus } from "@/lib/projectStatus";
import type { Project } from "@/types";

export interface ProjectInfoHeaderProps {
  project: Project;
  index: number;
  headingId: string;
}

/**
 * Top metadata and accessible `<h3>` heading block for a showcase row.
 */
export function ProjectInfoHeader({ project, index, headingId }: ProjectInfoHeaderProps) {
  const indexLabel = String(index + 1).padStart(2, "0");
  const status = getProjectStatus(project);
  const hasDashSplit = project.title.includes(" – ");
  const [shortTitle, subtitle] = hasDashSplit ? project.title.split(" – ", 2) : [project.title, ""];

  return (
    <div className="flex flex-col gap-3">
      {/* Top row: Outlined index + category + status */}
      <div className="flex flex-wrap items-center gap-3">
        <span
          aria-hidden="true"
          className="font-display project-index-num text-4xl leading-none font-bold select-none sm:text-5xl"
        >
          {indexLabel}
        </span>

        <div className="flex flex-wrap items-center gap-2">
          <span className="neon-border-glow inline-flex items-center rounded-full bg-[var(--neon-soft)] px-3 py-1 text-xs font-semibold tracking-wider text-[var(--neon)] uppercase">
            <span className="sr-only">Category: </span>
            {project.category}
          </span>

          <ProjectStatusPill status={status} />
        </div>
      </div>

      {/* Award badge if present */}
      {project.badge ? (
        <div>
          <span
            aria-label={`Award: ${project.badge}`}
            className="neon-border-glow font-display inline-flex max-w-full flex-wrap items-center gap-1.5 rounded-full bg-[var(--neon-soft)] px-3 py-1 text-xs font-semibold text-[var(--neon)]"
          >
            <Trophy className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="break-words">{project.badge}</span>
          </span>
        </div>
      ) : null}

      {/* Accessible Heading + neon subtitle */}
      {hasDashSplit ? (
        <div>
          <h3
            id={headingId}
            className="font-display text-glow font-bold text-balance break-words text-[var(--text)]"
            style={{ fontSize: "clamp(1.35rem, 1.4vw + 0.95rem, 1.95rem)", lineHeight: 1.2 }}
          >
            <span className="sr-only">{project.title}</span>
            <span aria-hidden="true">{shortTitle}</span>
          </h3>
          <p
            aria-hidden="true"
            className="mt-1 text-sm font-medium text-[var(--neon)] sm:text-base"
          >
            {subtitle}
          </p>
        </div>
      ) : (
        <h3
          id={headingId}
          className="font-display text-glow font-bold text-balance break-words text-[var(--text)]"
          style={{ fontSize: "clamp(1.35rem, 1.4vw + 0.95rem, 1.95rem)", lineHeight: 1.2 }}
        >
          {project.title}
        </h3>
      )}
    </div>
  );
}

export interface ProjectInfoBodyProps {
  project: Project;
}

/**
 * Description, resume metric stat block, key highlights (first 3 + More details),
 * tech stack, and conditional Live Demo / Source Code CTA buttons.
 */
export function ProjectInfoBody({ project }: ProjectInfoBodyProps) {
  const shortTitle = project.title.includes(" – ")
    ? project.title.split(" – ", 1)[0]
    : project.title;
  const { live: liveUrl, source: githubUrl } = getProjectLinks(project);
  const primaryHighlights = project.highlights.slice(0, 3);
  const extraHighlights = project.highlights.slice(3);

  return (
    <div className="flex flex-col gap-5">
      <p className="max-w-prose text-sm leading-relaxed text-[var(--text)]/90 sm:text-base">
        {project.description}
      </p>

      {/* Optional single verified resume metric */}
      {project.metric ? (
        <div className="glass inline-flex w-fit items-baseline gap-3 rounded-xl border border-[var(--border-strong)] px-4 py-2.5 shadow-[var(--glow-sm)]">
          <span
            className="font-display text-glow font-bold text-[var(--neon)]"
            style={{ fontSize: "clamp(1.35rem, 1.6vw + 0.85rem, 1.9rem)", lineHeight: 1 }}
          >
            {project.metric.value}
          </span>
          <span className="text-xs font-medium text-[var(--text-muted)] sm:text-sm">
            {project.metric.label}
          </span>
        </div>
      ) : null}

      {/* Key highlights: first 3 visible, remainder in native details */}
      {primaryHighlights.length > 0 ? (
        <div>
          <p className="font-mono-tech mb-2.5 text-xs tracking-wider text-[var(--text-muted)] uppercase">
            Key highlights
          </p>
          <ul className="flex flex-col gap-2 text-sm text-[var(--text)]/90">
            {primaryHighlights.map((bullet) => (
              <li key={bullet} className="flex items-start gap-2.5">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-[var(--neon)]" aria-hidden="true" />
                <span>{bullet}</span>
              </li>
            ))}
          </ul>

          {extraHighlights.length > 0 ? (
            <details className="group/details mt-3 rounded-xl border border-[var(--border)] bg-[var(--surface)]/70">
              <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 rounded-xl px-4 py-2 text-sm font-medium text-[var(--text)] transition-colors hover:text-[var(--neon)] [&::-webkit-details-marker]:hidden">
                <span>More details</span>
                <ChevronDown
                  className="h-4 w-4 shrink-0 text-[var(--neon)] transition-transform duration-200 group-open/details:rotate-180"
                  aria-hidden="true"
                />
              </summary>
              <ul className="flex flex-col gap-2 border-t border-[var(--border)] px-4 py-3 text-sm text-[var(--text-muted)]">
                {extraHighlights.map((bullet) => (
                  <li key={bullet} className="flex items-start gap-2.5">
                    <Check
                      className="mt-0.5 h-4 w-4 shrink-0 text-[var(--neon)]"
                      aria-hidden="true"
                    />
                    <span>{bullet}</span>
                  </li>
                ))}
              </ul>
            </details>
          ) : null}
        </div>
      ) : null}

      {/* Tech stack */}
      <div>
        <p className="font-mono-tech mb-2 text-xs tracking-wider text-[var(--text-muted)] uppercase">
          Tech stack
        </p>
        <ul aria-label="Technologies used" className="flex flex-wrap gap-2">
          {project.tech.map((techName) => (
            <TechChip
              key={techName}
              as="li"
              label={techName}
              className="min-h-8 px-3 py-1 text-xs"
            />
          ))}
        </ul>
      </div>

      {/* Action buttons */}
      <div className="flex flex-wrap items-center gap-3 pt-1 max-[399px]:flex-col max-[399px]:items-stretch">
        {liveUrl ? (
          <NeonButton
            href={liveUrl}
            external
            variant="primary"
            size="md"
            icon={<ExternalLink className="h-4 w-4" />}
            aria-label={`View ${shortTitle} live demo (opens in a new tab)`}
            className="max-[399px]:w-full"
          >
            Live Demo
          </NeonButton>
        ) : null}

        {githubUrl ? (
          <NeonButton
            href={githubUrl}
            external
            variant="outline"
            size="md"
            icon={<GithubIcon size={16} />}
            aria-label={`View ${shortTitle} source code on GitHub (opens in a new tab)`}
            className="max-[399px]:w-full"
          >
            Source Code
          </NeonButton>
        ) : null}

        {!liveUrl && !githubUrl ? (
          <p className="text-sm text-[var(--text-muted)]">Links coming soon</p>
        ) : null}
      </div>
    </div>
  );
}
