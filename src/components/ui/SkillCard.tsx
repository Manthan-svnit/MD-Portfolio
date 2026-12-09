"use client";

import { motion } from "framer-motion";
import { Code2, Layers, Wrench } from "lucide-react";
import { GlassCard } from "@/components/ui/GlassCard";
import { TechChip } from "@/components/ui/TechChip";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { cn } from "@/lib/utils";
import type { SkillCategory, SkillIconKey } from "@/types";

function renderCategoryIcon(icon: SkillIconKey) {
  switch (icon) {
    case "code":
      return <Code2 className="h-5 w-5" aria-hidden="true" />;
    case "layers":
      return <Layers className="h-5 w-5" aria-hidden="true" />;
    case "wrench":
      return <Wrench className="h-5 w-5" aria-hidden="true" />;
  }
}

export interface SkillCardProps {
  category: SkillCategory;
  index: number;
  className?: string;
}

/**
 * Glassmorphic skill category card with staggered chip entrance (disabled under reduced motion).
 */
export function SkillCard({ category, index, className }: SkillCardProps) {
  const reducedMotion = useReducedMotion();
  const staggerDelay = Math.min(0.03, 0.5 / Math.max(1, category.skills.length));

  const headerRow = (
    <div className="flex items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[var(--border-strong)] bg-[var(--neon-soft)] text-[var(--neon)] shadow-[var(--glow-sm)]">
          {renderCategoryIcon(category.icon)}
        </div>
        <h3 className="font-display text-base font-semibold text-balance break-words text-[var(--text)] sm:text-lg">
          {category.category}
        </h3>
      </div>

      <span
        aria-label={`${category.skills.length} skills`}
        className="neon-border-glow inline-flex shrink-0 items-center rounded-full bg-[var(--neon-soft)] px-2.5 py-0.5 text-xs font-semibold text-[var(--neon)]"
      >
        {category.skills.length}
      </span>
    </div>
  );

  if (reducedMotion) {
    return (
      <div className={cn("h-full min-w-0", className)}>
        <GlassCard
          as="article"
          padding="md"
          animate={false}
          className="hud-corners flex h-full flex-col"
        >
          {headerRow}
          <ul
            aria-label={`${category.category} skills`}
            className="mt-5 flex flex-wrap gap-2 sm:gap-2.5"
          >
            {category.skills.map((skill) => (
              <TechChip key={skill} as="li" label={skill} />
            ))}
          </ul>
        </GlassCard>
      </div>
    );
  }

  return (
    <motion.div
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.1 }}
      variants={{
        hidden: { opacity: 0, y: 16 },
        visible: {
          opacity: 1,
          y: 0,
          transition: {
            duration: 0.45,
            delay: index * 0.08,
            ease: "easeOut",
            when: "beforeChildren",
            staggerChildren: staggerDelay,
          },
        },
      }}
      className={cn("h-full min-w-0", className)}
    >
      <GlassCard
        as="article"
        padding="md"
        animate={false}
        className="hud-corners flex h-full flex-col"
      >
        {headerRow}
        <ul
          aria-label={`${category.category} skills`}
          className="mt-5 flex flex-wrap gap-2 sm:gap-2.5"
        >
          {category.skills.map((skill) => (
            <motion.li
              key={skill}
              variants={{
                hidden: { opacity: 0, y: 8 },
                visible: {
                  opacity: 1,
                  y: 0,
                  transition: { duration: 0.25, ease: "easeOut" },
                },
              }}
              className="list-none"
            >
              <TechChip as="span" label={skill} />
            </motion.li>
          ))}
        </ul>
      </GlassCard>
    </motion.div>
  );
}
