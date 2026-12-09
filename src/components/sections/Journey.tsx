"use client";

import { useRef, useSyncExternalStore } from "react";
import { motion, useScroll } from "framer-motion";
import {
  Award,
  Calendar,
  CalendarDays,
  Code2,
  ExternalLink,
  Flag,
  GraduationCap,
  MapPin,
  Rocket,
  Target,
  Trophy,
} from "lucide-react";
import { AnimatedCounter } from "@/components/ui/AnimatedCounter";
import { Container } from "@/components/ui/Container";
import { GlassCard } from "@/components/ui/GlassCard";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { TechChip } from "@/components/ui/TechChip";
import { achievements, getSortedJourneyItems } from "@/data/experience";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { getUsableUrl } from "@/lib/url";
import { cn } from "@/lib/utils";
import type { AchievementIconKey, JourneyFocusIcon, JourneyItem } from "@/types";

const LG_QUERY = "(min-width: 1024px)";

function subscribeLg(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const mq = window.matchMedia(LG_QUERY);
  mq.addEventListener("change", callback);
  return () => mq.removeEventListener("change", callback);
}

function getLgSnapshot(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia(LG_QUERY).matches;
}

function getLgServerSnapshot(): boolean {
  return false;
}

function renderFocusIcon(icon?: JourneyFocusIcon) {
  switch (icon) {
    case "code":
      return <Code2 className="h-4 w-4" />;
    case "events":
      return <CalendarDays className="h-4 w-4" />;
    case "bootcamp":
      return <Rocket className="h-4 w-4" />;
    default:
      return <Code2 className="h-4 w-4" />;
  }
}

function renderAchievementIcon(icon: AchievementIconKey) {
  switch (icon) {
    case "trophy":
      return <Trophy className="h-5 w-5" aria-hidden="true" />;
    case "flag":
      return <Flag className="h-5 w-5" aria-hidden="true" />;
    case "code":
      return <Code2 className="h-5 w-5" aria-hidden="true" />;
    case "target":
      return <Target className="h-5 w-5" aria-hidden="true" />;
  }
}

function TimelineNode({
  type,
  current,
  reducedMotion,
}: {
  type: JourneyItem["type"];
  current: boolean;
  reducedMotion: boolean;
}) {
  const isEducation = type === "education";
  const litClass = "border-[var(--neon)] shadow-[var(--glow-md)]";

  if (reducedMotion) {
    return (
      <div
        aria-hidden="true"
        className={cn(
          "absolute top-6 left-3.5 z-10 flex -translate-x-1/2 items-center justify-center rounded-full border bg-[var(--bg)] sm:left-5 lg:left-1/2",
          isEducation ? "h-9 w-9" : "h-7 w-7",
          litClass,
        )}
      >
        {isEducation ? (
          <GraduationCap className="h-4 w-4 text-[var(--neon)]" />
        ) : (
          <span className="h-3.5 w-3.5 rounded-full bg-[var(--neon)] shadow-[var(--glow-sm)]" />
        )}
      </div>
    );
  }

  return (
    <motion.div
      aria-hidden="true"
      initial={{ borderColor: "var(--border)", boxShadow: "0 0 0 rgba(0, 212, 255, 0)" }}
      whileInView={{
        borderColor: "var(--neon)",
        boxShadow: "var(--glow-md)",
      }}
      viewport={{ once: true, amount: 0.4 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
      className={cn(
        "absolute top-6 left-3.5 z-10 flex -translate-x-1/2 items-center justify-center rounded-full border bg-[var(--bg)] sm:left-5 lg:left-1/2",
        isEducation ? "h-9 w-9" : "h-7 w-7",
      )}
    >
      {current && !isEducation ? (
        <span className="pointer-events-none absolute -inset-1.5 animate-[neon-pulse_2.4s_ease-in-out_infinite] rounded-full border border-[var(--neon)]/40" />
      ) : null}
      {isEducation ? (
        <GraduationCap className="h-4 w-4 text-[var(--neon)]" />
      ) : (
        <span className="h-3.5 w-3.5 rounded-full bg-[var(--neon)] shadow-[var(--glow-sm)]" />
      )}
    </motion.div>
  );
}

/**
 * Journey section: chronological positions + education timeline and achievements grid.
 */
export function Journey() {
  const reducedMotion = useReducedMotion();
  const isLg = useSyncExternalStore(subscribeLg, getLgSnapshot, getLgServerSnapshot);
  const listRef = useRef<HTMLDivElement | null>(null);

  const { scrollYProgress } = useScroll({
    target: listRef,
    offset: ["start 70%", "end 60%"],
  });

  const sortedItems = getSortedJourneyItems();

  return (
    <section
      id="journey"
      aria-labelledby="journey-heading"
      className="scroll-mt-20 py-14 sm:py-20 md:py-28 lg:py-32"
    >
      <Container>
        <SectionHeading
          id="journey-heading"
          title="Journey"
          subtitle="Where I study, what I lead, and what I've won."
          align="center"
        />

        {/* Chronological Timeline */}
        <div ref={listRef} className="relative mt-10 overflow-x-clip sm:mt-14">
          {/* Base vertical line */}
          <div
            aria-hidden="true"
            className="absolute top-0 bottom-0 left-3.5 w-[2px] -translate-x-1/2 bg-[var(--border)] sm:left-5 lg:left-1/2"
          />

          {/* Scroll-driven bright neon progress line */}
          <motion.div
            aria-hidden="true"
            style={{ scaleY: reducedMotion ? 1 : scrollYProgress }}
            className="absolute top-0 bottom-0 left-3.5 w-[2px] origin-top -translate-x-1/2 bg-[image:var(--gradient-neon)] shadow-[var(--glow-sm)] sm:left-5 lg:left-1/2"
          />

          <ol className="relative flex flex-col gap-6 sm:gap-10">
            {sortedItems.map((item, index) => {
              const isLeft = index % 2 === 0;
              const slideX = isLg ? (isLeft ? -20 : 20) : 0;
              const slideY = isLg ? 0 : 20;

              const cardBody = (
                <GlassCard
                  as="article"
                  padding="md"
                  animate={false}
                  className="hud-corners w-full min-w-0"
                >
                  <h3
                    className="font-display font-semibold text-balance break-words text-[var(--text)]"
                    style={{ fontSize: "clamp(1rem, 1.2vw + 0.8rem, 1.375rem)" }}
                  >
                    {item.title}
                  </h3>

                  <p className="mt-1 text-sm font-medium text-[var(--neon)] sm:text-base">
                    {item.organization}
                  </p>

                  {/* Meta chips row */}
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <span className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface-strong)] px-3 py-1 text-xs text-[var(--text-muted)]">
                      <Calendar
                        className="h-3.5 w-3.5 shrink-0 text-[var(--neon)]"
                        aria-hidden="true"
                      />
                      <span>{item.period}</span>
                    </span>

                    <span className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface-strong)] px-3 py-1 text-xs text-[var(--text-muted)]">
                      <MapPin
                        className="h-3.5 w-3.5 shrink-0 text-[var(--neon)]"
                        aria-hidden="true"
                      />
                      <span>{item.location}</span>
                    </span>

                    {item.current ? (
                      <span className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--neon-soft)] px-3 py-1 text-xs font-medium text-[var(--neon)]">
                        <span
                          aria-hidden="true"
                          className={cn(
                            "h-2 w-2 rounded-full bg-[var(--neon)]",
                            !reducedMotion && "animate-[neon-pulse_2s_ease-in-out_infinite]",
                          )}
                        />
                        <span>Current</span>
                      </span>
                    ) : null}
                  </div>

                  {/* Position focus tag */}
                  {item.type === "position" && item.focus ? (
                    <div className="mt-4">
                      <TechChip label={item.focus} icon={renderFocusIcon(item.focusIcon)} />
                    </div>
                  ) : null}

                  {/* Education GPA badge + coursework chips */}
                  {item.type === "education" ? (
                    <div className="mt-4 flex flex-col gap-3">
                      {item.gpa ? (
                        <div>
                          <span className="neon-border-glow inline-flex items-center rounded-full bg-[var(--neon-soft)] px-3.5 py-1 text-xs font-semibold text-[var(--neon)]">
                            {item.gpa}
                          </span>
                        </div>
                      ) : null}

                      {item.coursework && item.coursework.length > 0 ? (
                        <ul aria-label="Coursework" className="flex flex-wrap gap-2">
                          {item.coursework.map((course) => (
                            <TechChip key={course} as="li" label={course} />
                          ))}
                        </ul>
                      ) : null}
                    </div>
                  ) : null}
                </GlassCard>
              );

              return (
                <li key={item.id} className="relative flex items-start pl-9 sm:pl-14 lg:pl-0">
                  <TimelineNode
                    type={item.type}
                    current={item.current}
                    reducedMotion={reducedMotion}
                  />

                  {/* Horizontal connector on lg+ */}
                  <span
                    aria-hidden="true"
                    className={cn(
                      "absolute top-9 hidden h-[1px] w-[5%] bg-[var(--border-strong)] lg:block",
                      isLeft ? "right-1/2" : "left-1/2",
                    )}
                  />

                  {reducedMotion ? (
                    <div
                      className={cn(
                        "w-full min-w-0 lg:w-[45%]",
                        isLeft ? "lg:mr-auto" : "lg:ml-auto",
                      )}
                    >
                      {cardBody}
                    </div>
                  ) : (
                    <motion.div
                      initial={{ opacity: 0, x: slideX, y: slideY }}
                      whileInView={{ opacity: 1, x: 0, y: 0 }}
                      viewport={{ once: true, amount: 0.1 }}
                      transition={{ duration: 0.5, delay: index * 0.08, ease: "easeOut" }}
                      className={cn(
                        "w-full min-w-0 lg:w-[45%]",
                        isLeft ? "lg:mr-auto" : "lg:ml-auto",
                      )}
                    >
                      {cardBody}
                    </motion.div>
                  )}
                </li>
              );
            })}
          </ol>
        </div>

        {/* Achievements */}
        <div className="mt-14 flex flex-col items-center text-center sm:mt-20">
          <h3 className="font-display text-glow font-bold text-[var(--text)]">Achievements</h3>
          <span aria-hidden="true" className="neon-underline mt-3" />
        </div>

        <div className="mt-8 grid grid-cols-1 gap-4 sm:mt-10 sm:grid-cols-2 sm:gap-6 xl:grid-cols-4">
          {achievements.map((achievement) => (
            <GlassCard
              key={achievement.id}
              as="article"
              padding="md"
              className={cn(
                "hud-corners flex h-full min-w-0 flex-col",
                achievement.highlight && "border-[var(--border-strong)] shadow-[var(--glow-sm)]",
              )}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[var(--border-strong)] bg-[var(--neon-soft)] text-[var(--neon)] shadow-[var(--glow-sm)]">
                  {renderAchievementIcon(achievement.icon)}
                </div>

                {achievement.badge ? (
                  <span className="neon-border-glow inline-flex items-center rounded-full bg-[var(--neon-soft)] px-3 py-1 text-xs font-semibold text-[var(--neon)]">
                    {achievement.badge}
                  </span>
                ) : null}
              </div>

              <h4 className="font-display mt-4 text-base font-semibold text-[var(--text)] sm:text-lg">
                {achievement.title}
              </h4>

              {achievement.stat ? (
                <div className="mt-3 flex flex-col gap-1">
                  <AnimatedCounter
                    value={achievement.stat.value}
                    suffix={achievement.stat.suffix}
                    ariaLabel="100 plus algorithmic problems solved"
                  />
                  <p className="text-sm font-medium text-[var(--text)]">{achievement.stat.label}</p>
                </div>
              ) : null}

              {achievement.description ? (
                <p className="mt-2 text-sm leading-relaxed text-[var(--text-muted)]">
                  {achievement.description}
                </p>
              ) : null}

              {achievement.items && achievement.items.length > 0 ? (
                <ul className="mt-3 flex flex-col gap-2 text-sm text-[var(--text)]">
                  {achievement.items.map((entry) => {
                    const certUrl = getUsableUrl(entry.url);
                    const visibleLabel = entry.urlLabel || "View certificate";
                    const accessibleLabel = `${visibleLabel} — ${entry.label} (opens in a new tab)`;

                    return (
                      <li key={entry.label} className="flex flex-col gap-1">
                        <div className="flex items-center gap-2.5">
                          <span
                            aria-hidden="true"
                            className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--neon)] shadow-[var(--glow-sm)]"
                          />
                          <span>{entry.label}</span>
                        </div>
                        {certUrl ? (
                          <div className="pl-4">
                            <a
                              href={certUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={accessibleLabel}
                              className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium text-[var(--neon)] transition-colors hover:bg-[var(--neon-soft)] hover:underline"
                            >
                              <Award className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                              <span>{visibleLabel}</span>
                              <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                            </a>
                          </div>
                        ) : null}
                      </li>
                    );
                  })}
                </ul>
              ) : null}

              {achievement.tech && achievement.tech.length > 0 ? (
                <ul className="mt-auto flex flex-wrap gap-2 pt-4">
                  {achievement.tech.map((techName) => (
                    <TechChip key={techName} as="li" label={techName} />
                  ))}
                </ul>
              ) : null}

              {achievement.links && achievement.links.length > 0 ? (
                <ul className="mt-auto flex flex-wrap gap-2 pt-4">
                  {achievement.links.map((itemLink) =>
                    itemLink.url ? (
                      <li key={itemLink.label}>
                        <a
                          href={itemLink.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="glass inline-flex min-h-11 items-center rounded-full border border-[var(--border)] px-4 py-2 text-sm text-[var(--text)] transition-[border-color,box-shadow] duration-200 hover:border-[var(--border-strong)] hover:text-[var(--neon)] hover:shadow-[var(--glow-sm)]"
                        >
                          {itemLink.label}
                        </a>
                      </li>
                    ) : (
                      <TechChip key={itemLink.label} as="li" label={itemLink.label} />
                    ),
                  )}
                </ul>
              ) : null}
            </GlassCard>
          ))}
        </div>
      </Container>
    </section>
  );
}
