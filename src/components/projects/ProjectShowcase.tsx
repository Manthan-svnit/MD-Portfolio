"use client";

import { motion } from "framer-motion";
import { DeviceFrame } from "@/components/projects/DeviceFrame";
import { PreviewCarousel } from "@/components/projects/PreviewCarousel";
import { ProjectInfoBody, ProjectInfoHeader } from "@/components/projects/ProjectInfo";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { cn } from "@/lib/utils";
import type { Project, ProjectImage } from "@/types";

export interface ProjectShowcaseProps {
  project: Project;
  images: ProjectImage[];
  index: number;
}

/**
 * Full-width alternating project showcase row with semantic heading -> media -> info DOM order,
 * stacked media-first layout on mobile, 7/5 device + info split on desktop, and reduced-motion-safe reveal.
 */
export function ProjectShowcase({ project, images, index }: ProjectShowcaseProps) {
  const reducedMotion = useReducedMotion();
  const headingId = `showcase-title-${project.id}`;
  const isMediaLeft = index % 2 === 1;
  const shortTitle = project.title.includes(" – ")
    ? project.title.split(" – ", 1)[0]
    : project.title;

  const headerInner = <ProjectInfoHeader project={project} index={index} headingId={headingId} />;

  const mediaInner = (
    <div className="relative">
      {/* Faint static radial glow behind the device frame */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-6 -z-10 rounded-full bg-[radial-gradient(ellipse_at_center,var(--neon-soft),transparent_70%)] opacity-85"
      />
      <DeviceFrame device={project.device}>
        <PreviewCarousel
          images={images}
          projectTitle={project.title}
          shortTitle={shortTitle}
          icon={project.icon}
          device={project.device}
        />
      </DeviceFrame>
    </div>
  );

  const bodyInner = <ProjectInfoBody project={project} />;

  // DOM order stays: heading -> media -> info body.
  // Visual order below lg: media (order-1), heading (order-2), info body (order-3).
  // Visual order lg+: 12-col grid with media 7/12 (odd left / even right) and info 5/12.
  const headerSlotClass = cn(
    "order-2 lg:order-none lg:col-span-5 lg:row-start-1",
    isMediaLeft ? "lg:col-start-8" : "lg:col-start-1",
  );
  const mediaSlotClass = cn(
    "order-1 lg:order-none lg:col-span-7 lg:row-start-1 lg:row-span-2 lg:self-center",
    isMediaLeft ? "lg:col-start-1" : "lg:col-start-6",
  );
  const bodySlotClass = cn(
    "order-3 lg:order-none lg:col-span-5 lg:row-start-2",
    isMediaLeft ? "lg:col-start-8" : "lg:col-start-1",
  );

  return (
    <article
      aria-labelledby={headingId}
      className="grid grid-cols-1 items-start gap-y-5 lg:grid-cols-12 lg:grid-rows-[auto_1fr] lg:gap-x-12 lg:gap-y-4"
    >
      {reducedMotion ? (
        <div className={headerSlotClass}>{headerInner}</div>
      ) : (
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.45, delay: 0.05, ease: "easeOut" }}
          className={headerSlotClass}
        >
          {headerInner}
        </motion.div>
      )}

      {reducedMotion ? (
        <div className={mediaSlotClass}>{mediaInner}</div>
      ) : (
        <motion.div
          initial={{ opacity: 0, x: isMediaLeft ? -22 : 22 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.5, ease: "easeOut" }}
          className={mediaSlotClass}
        >
          {mediaInner}
        </motion.div>
      )}

      {reducedMotion ? (
        <div className={bodySlotClass}>{bodyInner}</div>
      ) : (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.45, delay: 0.1, ease: "easeOut" }}
          className={bodySlotClass}
        >
          {bodyInner}
        </motion.div>
      )}
    </article>
  );
}
