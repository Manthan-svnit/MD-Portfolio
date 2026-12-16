"use client";

import { motion } from "framer-motion";
import { ArrowUpRight, BookOpen, Brain, Network, Swords } from "lucide-react";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { cn } from "@/lib/utils";
import type { HeroDomainIconKey, ResolvedHeroDomain } from "@/types";

export interface DomainCardsProps {
  domains: ResolvedHeroDomain[];
  ready: boolean;
}

function renderDomainIcon(icon: HeroDomainIconKey) {
  switch (icon) {
    case "brain":
      return <Brain className="h-4 w-4" aria-hidden="true" />;
    case "network":
      return <Network className="h-4 w-4" aria-hidden="true" />;
    case "research":
      return <BookOpen className="h-4 w-4" aria-hidden="true" />;
    case "game":
      return <Swords className="h-4 w-4" aria-hidden="true" />;
  }
}

const SLOTS_BY_COUNT: Record<3 | 4 | 5, readonly string[]> = {
  3: [
    "lg:top-[3%] lg:right-0 ai-domain-float-1",
    "lg:top-[38%] lg:-left-4 xl:-left-10 ai-domain-float-2",
    "lg:bottom-[9%] lg:right-0 ai-domain-float-3",
  ],
  4: [
    "lg:top-[2%] lg:right-0 ai-domain-float-1",
    "lg:top-[18%] lg:-left-4 xl:-left-10 ai-domain-float-2",
    "lg:bottom-[9%] lg:-right-3 xl:right-0 ai-domain-float-3",
    "lg:bottom-[9%] lg:-left-2 xl:-left-5 ai-domain-float-4",
  ],
  5: [
    "lg:top-[2%] lg:right-0 ai-domain-float-1",
    "lg:top-[18%] lg:-left-4 xl:-left-10 ai-domain-float-2",
    "lg:top-[43%] lg:-right-4 xl:-right-6 ai-domain-float-5",
    "lg:bottom-[9%] lg:-right-3 xl:right-0 ai-domain-float-3",
    "lg:bottom-[9%] lg:-left-2 xl:-left-5 ai-domain-float-4",
  ],
};

function getDesktopSlots(count: number): readonly string[] {
  if (count <= 3) return SLOTS_BY_COUNT[3];
  if (count === 4) return SLOTS_BY_COUNT[4];
  return SLOTS_BY_COUNT[5];
}

function getMobileGridClass(count: number): string {
  if (count <= 3) {
    return "grid-cols-1 min-[420px]:grid-cols-3";
  }
  if (count === 4) {
    return "grid-cols-2 sm:grid-cols-4";
  }
  return "grid-cols-2 sm:grid-cols-5";
}

/**
 * Compact glass domain tag cards around the AI Core (`lg+` floating around the sphere,
 * `<lg` responsive multi-column grid below the scene). Plain static tags by default;
 * entries with a safe HTTPS `href` render as accessible external links.
 */
export function DomainCards({ domains, ready }: DomainCardsProps) {
  const reducedMotion = useReducedMotion();
  const desktopSlots = getDesktopSlots(domains.length);
  const mobileGridClass = getMobileGridClass(domains.length);

  return (
    <div className="relative z-30 mt-5 w-full lg:pointer-events-none lg:absolute lg:inset-0 lg:mt-0">
      <ul aria-label="Areas of work" className={cn("grid gap-2.5 lg:block", mobileGridClass)}>
        {domains.map((domain, idx) => {
          const slotPos = desktopSlots[idx % desktopSlots.length];

          const innerContent = (
            <>
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--neon-soft)] text-[var(--neon)] shadow-[var(--glow-sm)]">
                {renderDomainIcon(domain.icon)}
              </span>

              <span className="min-w-0 flex-1">
                <span className="flex items-center justify-between gap-1">
                  <span className="font-mono-tech block truncate text-[11px] leading-tight tracking-[0.12em] text-[var(--neon)] uppercase">
                    {domain.mono}
                  </span>
                  {domain.href ? (
                    <ArrowUpRight
                      aria-hidden="true"
                      className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[var(--neon)]"
                    />
                  ) : null}
                </span>

                <span className="font-display mt-0.5 block text-[13px] leading-tight font-semibold break-words text-[var(--text)]">
                  {domain.label}
                </span>

                {domain.note ? (
                  <span className="mt-0.5 block text-xs leading-tight break-words text-[var(--text-muted)]">
                    {domain.note}
                  </span>
                ) : null}
              </span>
            </>
          );

          const sharedCardClasses =
            "ai-domain-card glass-strong neon-border-glow flex h-full w-full items-center gap-2 rounded-xl p-2 text-left lg:h-auto lg:w-auto lg:min-w-[128px] lg:max-w-[154px] xl:max-w-[172px] lg:p-2";

          const cardElement = domain.href ? (
            <a
              href={domain.href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={
                domain.note
                  ? `${domain.label}: ${domain.note} (opens in a new tab)`
                  : `${domain.label} (opens in a new tab)`
              }
              className={cn(
                sharedCardClasses,
                "ai-domain-link glass-hover group pointer-events-auto min-h-11",
              )}
            >
              {innerContent}
            </a>
          ) : (
            <div className={cn(sharedCardClasses, "pointer-events-auto cursor-default")}>
              {innerContent}
            </div>
          );

          if (reducedMotion) {
            return (
              <li
                key={domain.id}
                className={cn("list-none lg:pointer-events-none lg:absolute", slotPos)}
              >
                {cardElement}
              </li>
            );
          }

          return (
            <motion.li
              key={domain.id}
              initial={{ opacity: 0, y: 10 }}
              animate={ready ? { opacity: 1, y: 0 } : { opacity: 0, y: 10 }}
              transition={{
                duration: 0.42,
                delay: ready ? 1.45 + idx * 0.09 : 0,
                ease: "easeOut",
              }}
              className={cn("list-none lg:pointer-events-none lg:absolute", slotPos)}
            >
              {cardElement}
            </motion.li>
          );
        })}
      </ul>
    </div>
  );
}
