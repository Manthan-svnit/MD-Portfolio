"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { motion } from "framer-motion";
import {
  Brain,
  ChevronDown,
  ExternalLink,
  FileText,
  ShoppingBag,
  Smartphone,
  Trophy,
  Video,
} from "lucide-react";
import { GlassCard } from "@/components/ui/GlassCard";
import { GithubIcon } from "@/components/ui/icons";
import { NeonButton } from "@/components/ui/NeonButton";
import { TechChip } from "@/components/ui/TechChip";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { getUsableRepoUrl, getUsableUrl } from "@/lib/url";
import type { Project, ProjectIconKey } from "@/types";

const FINE_POINTER_QUERY = "(hover: hover) and (pointer: fine)";
const MAX_TILT_DEG = 4;

function subscribeFinePointer(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const mq = window.matchMedia(FINE_POINTER_QUERY);
  mq.addEventListener("change", callback);
  return () => mq.removeEventListener("change", callback);
}

function getFinePointerSnapshot(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia(FINE_POINTER_QUERY).matches;
}

function getFinePointerServerSnapshot(): boolean {
  return false;
}

function renderProjectIcon(icon: ProjectIconKey) {
  switch (icon) {
    case "file-text":
      return <FileText className="h-5 w-5" aria-hidden="true" />;
    case "smartphone":
      return <Smartphone className="h-5 w-5" aria-hidden="true" />;
    case "shopping-bag":
      return <ShoppingBag className="h-5 w-5" aria-hidden="true" />;
    case "video":
      return <Video className="h-5 w-5" aria-hidden="true" />;
    case "brain":
      return <Brain className="h-5 w-5" aria-hidden="true" />;
  }
}

export interface ProjectCardProps {
  project: Project;
  index: number;
  priority?: boolean;
  headingLevel?: "h2" | "h3";
}

/**
 * Interactive glassmorphic project card with cursor-following spotlight, subtle 3D tilt
 * (fine-pointer desktop only, disabled under reduced motion), accessible title split,
 * native details highlights toggle, and safe external links.
 */
export function ProjectCard({ project, index, headingLevel = "h3" }: ProjectCardProps) {
  const TitleHeading = headingLevel;
  const reducedMotion = useReducedMotion();
  const isFinePointer = useSyncExternalStore(
    subscribeFinePointer,
    getFinePointerSnapshot,
    getFinePointerServerSnapshot,
  );
  const interactiveHover = isFinePointer && !reducedMotion;

  const cardRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const el = cardRef.current;
    if (!el || !interactiveHover) return;

    let rafId = 0;
    let lastX = 0;
    let lastY = 0;

    const updateCardHover = () => {
      rafId = 0;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const x = lastX - rect.left;
      const y = lastY - rect.top;

      el.style.setProperty("--mx", `${x.toFixed(1)}px`);
      el.style.setProperty("--my", `${y.toFixed(1)}px`);

      const normX = (x / rect.width - 0.5) * 2;
      const normY = (y / rect.height - 0.5) * 2;
      const rotateY = normX * MAX_TILT_DEG;
      const rotateX = -normY * MAX_TILT_DEG;

      el.style.transform = `perspective(900px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg)`;
    };

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType && event.pointerType !== "mouse") return;
      lastX = event.clientX;
      lastY = event.clientY;
      if (rafId === 0) {
        rafId = window.requestAnimationFrame(updateCardHover);
      }
    };

    const onPointerLeave = () => {
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      el.style.transform = "";
    };

    el.addEventListener("pointermove", onPointerMove, { passive: true });
    el.addEventListener("pointerleave", onPointerLeave);

    return () => {
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
      }
      el.removeEventListener("pointermove", onPointerMove);
      el.removeEventListener("pointerleave", onPointerLeave);
      el.style.transform = "";
      el.style.removeProperty("--mx");
      el.style.removeProperty("--my");
    };
  }, [interactiveHover]);

  const hasDashSplit = project.title.includes(" – ");
  const [shortTitle, subtitle] = hasDashSplit ? project.title.split(" – ", 2) : [project.title, ""];

  const liveUrl = getUsableUrl(project.liveUrl);
  const githubUrl = getUsableRepoUrl(project.githubUrl);

  const cardInner = (
    <GlassCard
      ref={cardRef}
      as="article"
      padding="md"
      animate={false}
      className="hud-corners group relative flex h-full min-w-0 flex-col overflow-hidden transition-[transform,border-color,box-shadow] duration-200 ease-out"
    >
      {interactiveHover ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[inherit] opacity-0 transition-opacity duration-300 group-hover:opacity-100"
          style={{
            background:
              "radial-gradient(220px circle at var(--mx, 50%) var(--my, 50%), var(--neon-soft), transparent 75%)",
          }}
        />
      ) : null}

      <div className="relative z-10 flex h-full flex-col">
        {/* Top Row: Icon tile + Category pill */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[var(--border-strong)] bg-[var(--neon-soft)] text-[var(--neon)] shadow-[var(--glow-sm)]">
            {renderProjectIcon(project.icon)}
          </div>

          <span className="neon-border-glow inline-flex items-center rounded-full bg-[var(--neon-soft)] px-3 py-1 text-xs font-semibold tracking-wider text-[var(--neon)] uppercase">
            <span className="sr-only">Category: </span>
            {project.category}
          </span>
        </div>

        {/* Accessible Title / Subtitle Split */}
        {hasDashSplit ? (
          <>
            <TitleHeading
              className="font-display mt-4 font-semibold text-balance break-words text-[var(--text)]"
              style={{ fontSize: "clamp(1.05rem, 1vw + 0.9rem, 1.35rem)" }}
            >
              <span className="sr-only">{project.title}</span>
              <span aria-hidden="true">{shortTitle}</span>
            </TitleHeading>
            <p aria-hidden="true" className="mt-1 text-sm font-medium text-[var(--neon)]">
              {subtitle}
            </p>
          </>
        ) : (
          <TitleHeading
            className="font-display mt-4 font-semibold text-balance break-words text-[var(--text)]"
            style={{ fontSize: "clamp(1.05rem, 1vw + 0.9rem, 1.35rem)" }}
          >
            {project.title}
          </TitleHeading>
        )}

        {/* Optional Award Badge */}
        {project.badge ? (
          <div className="mt-3">
            <span
              aria-label={`Award: ${project.badge}`}
              className="neon-border-glow font-display inline-flex max-w-full flex-wrap items-center gap-1.5 rounded-full bg-[var(--neon-soft)] px-3 py-1 text-xs font-semibold text-[var(--neon)]"
            >
              <Trophy className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="break-words">{project.badge}</span>
            </span>
          </div>
        ) : null}

        {/* Description */}
        <p className="mt-3 text-sm leading-relaxed text-[var(--text)] sm:text-base">
          {project.description}
        </p>

        {/* Tech Chips */}
        <ul aria-label="Technologies used" className="mt-4 flex flex-wrap gap-2">
          {project.tech.map((techName) => (
            <TechChip
              key={techName}
              as="li"
              label={techName}
              className="min-h-8 px-3 py-1 text-xs"
            />
          ))}
        </ul>

        {/* Native Details Highlights Toggle */}
        {project.highlights.length > 0 ? (
          <details className="group/details mt-4 rounded-xl border border-[var(--border)] bg-[var(--surface-strong)]/60">
            <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 rounded-xl px-4 py-2 text-sm font-medium text-[var(--text)] transition-colors hover:text-[var(--neon)] [&::-webkit-details-marker]:hidden">
              <span>Key highlights</span>
              <ChevronDown
                className="h-4 w-4 shrink-0 text-[var(--neon)] transition-transform duration-200 group-open/details:rotate-180"
                aria-hidden="true"
              />
            </summary>
            <ul className="flex flex-col gap-2 border-t border-[var(--border)] px-4 py-3 text-sm text-[var(--text-muted)]">
              {project.highlights.map((bullet) => (
                <li key={bullet} className="flex items-start gap-2.5">
                  <span
                    aria-hidden="true"
                    className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--neon)] shadow-[var(--glow-sm)]"
                  />
                  <span>{bullet}</span>
                </li>
              ))}
            </ul>
          </details>
        ) : null}

        {/* Footer Links Row */}
        <div className="mt-auto flex flex-wrap items-center gap-3 pt-5">
          {liveUrl ? (
            <NeonButton
              href={liveUrl}
              external
              variant="primary"
              size="sm"
              icon={<ExternalLink className="h-4 w-4" />}
              aria-label={`View ${shortTitle} live site (opens in a new tab)`}
            >
              Live
            </NeonButton>
          ) : null}

          {githubUrl ? (
            <NeonButton
              href={githubUrl}
              external
              variant="outline"
              size="sm"
              icon={<GithubIcon size={16} />}
              aria-label={`View ${shortTitle} source code on GitHub (opens in a new tab)`}
            >
              GitHub
            </NeonButton>
          ) : null}

          {!liveUrl && !githubUrl ? (
            <p className="text-xs text-[var(--text-muted)]">Links coming soon</p>
          ) : null}
        </div>
      </div>
    </GlassCard>
  );

  if (reducedMotion) {
    return <div className="h-full min-w-0">{cardInner}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{
        duration: 0.45,
        delay: Math.min(index * 0.08, 0.3),
        ease: "easeOut",
      }}
      className="h-full min-w-0"
    >
      {cardInner}
    </motion.div>
  );
}
