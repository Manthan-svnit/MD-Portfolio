"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, LayoutGroup, motion } from "framer-motion";
import { Code2, Cpu, Layers, Wrench } from "lucide-react";
import { SkillIcon } from "@/components/skills/SkillIcons";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { cn } from "@/lib/utils";
import type { SkillCategory, SkillIconKey } from "@/types";

export interface SkillsShowcaseProps {
  categories: SkillCategory[];
}

interface FlatSkill {
  name: string;
  category: string;
  icon: SkillIconKey;
}

function renderTabIcon(icon: SkillIconKey | "all") {
  switch (icon) {
    case "all":
      return <Cpu className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
    case "code":
      return <Code2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
    case "layers":
      return <Layers className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
    case "wrench":
      return <Wrench className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
  }
}

/**
 * Interactive HUD tech arsenal matrix with category filter tabs, SVG skill tiles,
 * pointer spotlight tracking, and reduced-motion-safe layout transitions.
 */
export function SkillsShowcase({ categories }: SkillsShowcaseProps) {
  const reducedMotion = useReducedMotion();
  const [activeCategory, setActiveCategory] = useState<string>("All");
  const matrixRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number | null>(null);

  const allSkills = useMemo<FlatSkill[]>(
    () =>
      categories.flatMap((cat) =>
        cat.skills.map((skill) => ({
          name: skill,
          category: cat.category,
          icon: cat.icon,
        })),
      ),
    [categories],
  );

  const tabs = useMemo(
    () => [
      {
        id: "All",
        label: "All Modules",
        shortLabel: "All",
        icon: "all" as const,
        count: allSkills.length,
      },
      ...categories.map((cat) => ({
        id: cat.category,
        label: cat.category,
        shortLabel: cat.category,
        icon: cat.icon,
        count: cat.skills.length,
      })),
    ],
    [allSkills.length, categories],
  );

  const visibleSkills = useMemo(() => {
    if (activeCategory === "All") return allSkills;
    return allSkills.filter((skill) => skill.category === activeCategory);
  }, [activeCategory, allSkills]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reducedMotion || e.pointerType !== "mouse") return;
    const node = matrixRef.current;
    if (!node) return;
    const rect = node.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
    }
    rafRef.current = window.requestAnimationFrame(() => {
      node.style.setProperty("--skills-mx", `${x.toFixed(1)}px`);
      node.style.setProperty("--skills-my", `${y.toFixed(1)}px`);
      node.dataset.spotlight = "active";
    });
  };

  const handlePointerLeave = () => {
    const node = matrixRef.current;
    if (!node) return;
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    delete node.dataset.spotlight;
  };

  const headerTabs = (
    <div className="relative z-10 border-b border-[var(--border)] px-3 py-4 sm:px-6 sm:py-5">
      <div
        role="group"
        aria-label="Filter skills by category"
        className="flex flex-wrap items-center justify-center gap-2 sm:gap-2.5"
      >
        {tabs.map((tab) => {
          const isActive = activeCategory === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              aria-pressed={isActive}
              onClick={() => setActiveCategory(tab.id)}
              data-active={isActive ? "true" : "false"}
              className={cn(
                "skill-tab font-mono-tech relative inline-flex min-h-11 items-center gap-2 rounded-lg border px-3.5 py-2 text-xs tracking-wider uppercase transition-colors duration-200 sm:px-4 sm:text-[13px]",
                isActive
                  ? "border-[var(--border-strong)] text-[var(--neon)] shadow-[var(--glow-sm)]"
                  : "border-transparent bg-transparent text-[var(--text-muted)] hover:border-[var(--border)] hover:text-[var(--text)]",
              )}
            >
              {isActive ? (
                reducedMotion ? (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 rounded-lg bg-[var(--neon-soft)]"
                  />
                ) : (
                  <motion.span
                    layoutId="skills-active-tab"
                    transition={{ type: "spring", stiffness: 380, damping: 32 }}
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 rounded-lg bg-[var(--neon-soft)]"
                  />
                )
              ) : null}

              <span className="relative z-10 inline-flex items-center gap-2">
                {renderTabIcon(tab.icon)}
                <span>{tab.label}</span>
                <span
                  aria-hidden="true"
                  className={cn(
                    "rounded-md px-1.5 py-0.5 text-[11px] leading-none font-semibold",
                    isActive
                      ? "bg-[var(--neon)] text-[var(--bg)]"
                      : "bg-[var(--surface-strong)] text-[var(--text-muted)]",
                  )}
                >
                  {tab.count}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );

  const footerTelemetry = (
    <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] px-4 py-3 text-[11px] tracking-[0.16em] text-[var(--text-muted)] uppercase sm:px-6">
      <div className="font-mono-tech inline-flex items-center gap-2">
        <span
          aria-hidden="true"
          className="skills-live-dot h-2 w-2 rounded-full bg-[var(--neon)] shadow-[var(--glow-sm)]"
        />
        <span>
          MODULES: {visibleSkills.length}/{allSkills.length}
        </span>
      </div>
      <span className="font-mono-tech text-[var(--neon)]">
        {"// "}
        {activeCategory === "All" ? "ALL SYSTEMS READY" : activeCategory}
      </span>
    </div>
  );

  const gridBody = reducedMotion ? (
    <ul
      aria-label={activeCategory === "All" ? "All skills" : `${activeCategory} skills`}
      className="relative z-10 flex flex-wrap justify-center gap-3 px-4 py-7 sm:gap-3.5 sm:px-8 sm:py-10"
    >
      {visibleSkills.map((skill) => (
        <li key={`${skill.category}-${skill.name}`} className="list-none">
          <span className="skill-tile group">
            <span className="skill-tile-sheen" aria-hidden="true" />
            <span className="skill-tile-icon" aria-hidden="true">
              <SkillIcon name={skill.name} />
            </span>
            <span className="relative z-10 text-sm font-medium tracking-wide text-[var(--text)] sm:text-[15px]">
              {skill.name}
            </span>
          </span>
        </li>
      ))}
    </ul>
  ) : (
    <LayoutGroup>
      <motion.ul
        layout
        aria-label={activeCategory === "All" ? "All skills" : `${activeCategory} skills`}
        className="relative z-10 flex flex-wrap justify-center gap-3 px-4 py-7 sm:gap-3.5 sm:px-8 sm:py-10"
      >
        <AnimatePresence mode="popLayout">
          {visibleSkills.map((skill, idx) => (
            <motion.li
              key={`${skill.category}-${skill.name}`}
              layout
              initial={{ opacity: 0, scale: 0.92, y: 10 }}
              animate={{
                opacity: 1,
                scale: 1,
                y: 0,
                transition: {
                  duration: 0.28,
                  delay: Math.min(idx * 0.022, 0.35),
                  ease: [0.22, 1, 0.36, 1],
                  layout: { type: "spring", stiffness: 360, damping: 28 },
                },
              }}
              exit={{
                opacity: 0,
                scale: 0.9,
                transition: { duration: 0.16, ease: "easeIn" },
              }}
              className="list-none"
            >
              <span className="skill-tile group">
                <span className="skill-tile-sheen" aria-hidden="true" />
                <span className="skill-tile-icon" aria-hidden="true">
                  <SkillIcon name={skill.name} />
                </span>
                <span className="relative z-10 text-sm font-medium tracking-wide text-[var(--text)] sm:text-[15px]">
                  {skill.name}
                </span>
              </span>
            </motion.li>
          ))}
        </AnimatePresence>
      </motion.ul>
    </LayoutGroup>
  );

  const matrixCard = (
    <div
      ref={matrixRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="glass hud-corners skills-matrix relative overflow-hidden"
    >
      <div aria-hidden="true" className="bg-grid pointer-events-none absolute inset-0 opacity-60" />
      <div
        aria-hidden="true"
        className="skills-matrix-ambient pointer-events-none absolute inset-0"
      />
      <div
        aria-hidden="true"
        className="skills-matrix-spotlight pointer-events-none absolute inset-0"
      />

      {headerTabs}

      <div aria-live="polite" className="sr-only">
        Showing {visibleSkills.length} {visibleSkills.length === 1 ? "skill" : "skills"}
        {activeCategory === "All" ? "" : ` in ${activeCategory}`}
      </div>

      {gridBody}

      {footerTelemetry}
    </div>
  );

  if (reducedMotion) {
    return matrixCard;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{ duration: 0.45, ease: "easeOut" }}
    >
      {matrixCard}
    </motion.div>
  );
}
