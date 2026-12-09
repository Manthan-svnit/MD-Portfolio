"use client";

import { motion } from "framer-motion";
import { ArrowRight, FolderGit2, GraduationCap, Mail, MapPin, Target } from "lucide-react";
import { NeonButton } from "@/components/ui/NeonButton";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { scrollToSection } from "@/lib/scroll";

export type QuickFactIcon = "graduation" | "map" | "folder" | "target";

export interface QuickFact {
  id: string;
  icon: QuickFactIcon;
  label: string;
  value: string;
}

export interface AboutContentProps {
  bio: string[];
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

/**
 * Animated bio, quick facts grid, and section navigation buttons for the About section.
 */
export function AboutContent({ bio, facts }: AboutContentProps) {
  const reducedMotion = useReducedMotion();

  const bioBlock = (
    <div className="flex max-w-prose flex-col gap-4">
      {bio.map((paragraph) => (
        <p key={paragraph} className="text-base leading-relaxed text-pretty text-[var(--text)]">
          {paragraph}
        </p>
      ))}
    </div>
  );

  const factsGrid = (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {facts.map((fact) => (
        <div key={fact.id} className="glass flex items-start gap-3 p-3.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--neon-soft)] text-[var(--neon)] shadow-[var(--glow-sm)]">
            {renderFactIcon(fact.icon)}
          </div>
          <div className="min-w-0">
            <p className="text-xs text-[var(--text-muted)]">{fact.label}</p>
            <p className="mt-0.5 text-sm font-medium text-[var(--text)]">{fact.value}</p>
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
      <div className="flex flex-col gap-6">
        {bioBlock}
        {factsGrid}
        {buttonsRow}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.1 }}
        transition={{ duration: 0.45, ease: "easeOut" }}
      >
        {bioBlock}
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.1 }}
        transition={{ duration: 0.45, delay: 0.1, ease: "easeOut" }}
      >
        {factsGrid}
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.1 }}
        transition={{ duration: 0.45, delay: 0.2, ease: "easeOut" }}
      >
        {buttonsRow}
      </motion.div>
    </div>
  );
}
