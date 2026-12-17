"use client";

import { motion } from "framer-motion";
import { ArrowRight, FolderGit2, GraduationCap, Mail, MapPin, Target } from "lucide-react";
import { NeonButton } from "@/components/ui/NeonButton";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { scrollToSection } from "@/lib/scroll";
import type { BioParagraph } from "@/types";

export type QuickFactIcon = "graduation" | "map" | "folder" | "target";

export interface QuickFact {
  id: string;
  icon: QuickFactIcon;
  label: string;
  value: string;
}

export interface AboutContentProps {
  bio: BioParagraph[];
  facts: QuickFact[];
}

function renderFactIcon(icon: QuickFactIcon) {
  switch (icon) {
    case "graduation":
      return <GraduationCap className="h-4 w-4" aria-hidden="true" />;
    case "map":
      return <MapPin className="h-4 w-4" aria-hidden="true" />;
    case "folder":
      return <FolderGit2 className="h-4 w-4" aria-hidden="true" />;
    case "target":
      return <Target className="h-4 w-4" aria-hidden="true" />;
  }
}

function renderParagraph(segments: BioParagraph) {
  return segments.map((segment, idx) =>
    typeof segment === "string" ? (
      <span key={idx}>{segment}</span>
    ) : (
      <strong key={idx} className="text-neon font-medium">
        {segment.highlight}
      </strong>
    ),
  );
}

/**
 * Animated bio with structured highlighted phrases, quick facts grid,
 * and section navigation buttons for the About section.
 */
export function AboutContent({ bio, facts }: AboutContentProps) {
  const reducedMotion = useReducedMotion();

  const bioBlock = (
    <div className="flex max-w-prose flex-col gap-[1.25em]">
      {bio.map((paragraph, index) => {
        const paragraphEl = (
          <p
            key={index}
            className="leading-[1.75] text-pretty text-[var(--text)]"
            style={{ fontSize: "clamp(1rem, 0.35vw + 0.95rem, 1.125rem)" }}
          >
            {renderParagraph(paragraph)}
          </p>
        );

        if (reducedMotion) {
          return paragraphEl;
        }

        return (
          <motion.div
            key={index}
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.1 }}
            transition={{ duration: 0.4, delay: index * 0.08, ease: "easeOut" }}
          >
            {paragraphEl}
          </motion.div>
        );
      })}
    </div>
  );

  const factsGrid = (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1 lg:gap-3.5">
      {facts.map((fact) => (
        <div
          key={fact.id}
          className="glass hud-corners flex items-start gap-3.5 p-4 transition-colors hover:border-[var(--border-strong)]"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--neon-soft)] text-[var(--neon)] shadow-[var(--glow-sm)]">
            {renderFactIcon(fact.icon)}
          </div>
          <div className="min-w-0">
            <p className="font-mono-tech text-[11px] tracking-wider text-[var(--text-muted)] uppercase">
              {fact.label}
            </p>
            <p className="mt-1 text-sm font-medium text-[var(--text)]">{fact.value}</p>
          </div>
        </div>
      ))}
    </div>
  );

  const buttonsRow = (
    <div className="flex flex-col items-stretch gap-3 pt-1 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4">
      <NeonButton
        variant="primary"
        size="md"
        icon={<Mail className="h-4 w-4" />}
        onClick={() => scrollToSection("contact")}
        className="w-full sm:w-auto"
      >
        Get In Touch
      </NeonButton>
      <NeonButton
        variant="outline"
        size="md"
        iconRight={<ArrowRight className="h-4 w-4" />}
        onClick={() => scrollToSection("projects")}
        className="w-full sm:w-auto"
      >
        View Projects
      </NeonButton>
    </div>
  );

  if (reducedMotion) {
    return (
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start lg:gap-12">
        <div className="flex flex-col gap-6 lg:col-span-7">
          {bioBlock}
          {buttonsRow}
        </div>
        <div className="lg:col-span-5">{factsGrid}</div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start lg:gap-12">
      <div className="flex flex-col gap-6 lg:col-span-7">
        {bioBlock}

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.1 }}
          transition={{ duration: 0.45, delay: 0.24, ease: "easeOut" }}
        >
          {buttonsRow}
        </motion.div>
      </div>

      <motion.div
        className="lg:col-span-5"
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.1 }}
        transition={{ duration: 0.45, delay: 0.16, ease: "easeOut" }}
      >
        {factsGrid}
      </motion.div>
    </div>
  );
}
