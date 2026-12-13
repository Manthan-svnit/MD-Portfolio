"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import { ExternalLink, Trophy } from "lucide-react";
import { PreviewPlaceholder } from "@/components/projects/PreviewPlaceholder";
import { ProjectStatusPill } from "@/components/projects/ProjectStatusPill";
import { GlassCard } from "@/components/ui/GlassCard";
import { GithubIcon } from "@/components/ui/icons";
import { NeonButton } from "@/components/ui/NeonButton";
import { TechChip } from "@/components/ui/TechChip";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { getProjectLinks, getProjectStatus } from "@/lib/projectStatus";
import { cn } from "@/lib/utils";
import type { Project, ProjectImage } from "@/types";

const FINE_POINTER_QUERY = "(hover: hover) and (pointer: fine)";
const MAX_TILT_DEG = 3;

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

export interface ProjectCardProps {
  project: Project;
  images?: ProjectImage[];
  index: number;
  headingLevel?: "h2" | "h3";
}

/**
 * Compact archive project card for `/projects` with a 16:10 cover thumbnail (or blueprint
 * placeholder), status & category pills, 2-line summary, tech chips, and safe external links.
 */
export function ProjectCard({
  project,
  images = [],
  index,
  headingLevel = "h3",
}: ProjectCardProps) {
  const TitleHeading = headingLevel;
  const reducedMotion = useReducedMotion();
  const isFinePointer = useSyncExternalStore(
    subscribeFinePointer,
    getFinePointerSnapshot,
    getFinePointerServerSnapshot,
  );
  const interactiveHover = isFinePointer && !reducedMotion;

  const cardRef = useRef<HTMLElement | null>(null);
  const [imgFailed, setImgFailed] = useState(false);

  const handleThumbRef = useCallback((node: HTMLImageElement | null) => {
    if (node && node.complete && node.naturalWidth === 0) {
      setImgFailed(true);
    }
  }, []);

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

  const coverImage = images[0];
  const showCover = Boolean(coverImage) && !imgFailed;
  const status = getProjectStatus(project);
  const { live: liveUrl, source: githubUrl } = getProjectLinks(project);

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
        {/* 16:10 Cover Thumbnail or Blueprint Placeholder */}
        <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl border border-[var(--border-strong)] bg-[var(--bg)] shadow-[var(--glow-sm)]">
          {showCover && coverImage ? (
            <Image
              ref={handleThumbRef}
              src={coverImage.src}
              alt={coverImage.alt}
              fill
              sizes="(min-width: 1536px) 30vw, (min-width: 768px) 45vw, 92vw"
              quality={75}
              loading="lazy"
              onError={() => setImgFailed(true)}
              className={cn(
                "object-cover transition-transform duration-300 group-hover:scale-[1.02]",
                project.device === "phone" ? "object-center" : "object-top",
              )}
            />
          ) : (
            <PreviewPlaceholder title={project.title} icon={project.icon} compact />
          )}
        </div>

        {/* Status + Category Pills */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
          <ProjectStatusPill status={status} />

          <span className="neon-border-glow inline-flex items-center rounded-full bg-[var(--neon-soft)] px-3 py-1 text-xs font-semibold tracking-wider text-[var(--neon)] uppercase">
            <span className="sr-only">Category: </span>
            {project.category}
          </span>
        </div>

        {/* Accessible Title / Subtitle Split */}
        {hasDashSplit ? (
          <>
            <TitleHeading
              className="font-display mt-3.5 font-semibold text-balance break-words text-[var(--text)]"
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
            className="font-display mt-3.5 font-semibold text-balance break-words text-[var(--text)]"
            style={{ fontSize: "clamp(1.05rem, 1vw + 0.9rem, 1.35rem)" }}
          >
            {project.title}
          </TitleHeading>
        )}

        {/* Optional Award Badge */}
        {project.badge ? (
          <div className="mt-2.5">
            <span
              aria-label={`Award: ${project.badge}`}
              className="neon-border-glow font-display inline-flex max-w-full flex-wrap items-center gap-1.5 rounded-full bg-[var(--neon-soft)] px-3 py-1 text-xs font-semibold text-[var(--neon)]"
            >
              <Trophy className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="break-words">{project.badge}</span>
            </span>
          </div>
        ) : null}

        {/* 2-line Description */}
        <p className="mt-2.5 line-clamp-2 text-sm leading-relaxed text-[var(--text)]/90">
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

        {/* Footer Links Row */}
        <div className="mt-auto flex flex-wrap items-center gap-3 pt-5 max-[399px]:flex-col max-[399px]:items-stretch">
          {liveUrl ? (
            <NeonButton
              href={liveUrl}
              external
              variant="primary"
              size="sm"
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
              size="sm"
              icon={<GithubIcon size={16} />}
              aria-label={`View ${shortTitle} source code on GitHub (opens in a new tab)`}
              className="max-[399px]:w-full"
            >
              Source Code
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
