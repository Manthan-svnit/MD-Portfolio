import { Bot, Cpu, Terminal, Trophy } from "lucide-react";
import { getSortedJourneyItems } from "@/data/experience";
import { SHOW_RESUME_POSITIONS, leadership } from "@/data/leadership";
import type { LeadershipIconKey } from "@/types";
import { ExperienceReveal } from "./ExperienceReveal";

function renderLeadershipIcon(icon: LeadershipIconKey) {
  switch (icon) {
    case "bot":
      return <Bot className="h-6 w-6" aria-hidden="true" />;
    case "code":
      return <Terminal className="h-6 w-6" aria-hidden="true" />;
    case "events":
      return <Cpu className="h-6 w-6" aria-hidden="true" />;
    case "bootcamp":
      return <Trophy className="h-6 w-6" aria-hidden="true" />;
  }
}

/**
 * Leadership card block displaying primary leadership role and optional resume positions.
 */
export function LeadershipCard() {
  const resumePositions = SHOW_RESUME_POSITIONS
    ? getSortedJourneyItems().filter((item) => item.type === "position")
    : [];

  return (
    <div className="space-y-5">
      {leadership.map((item) => (
        <ExperienceReveal key={item.id}>
          <article className="glass glass-hover hud-corners rounded-[var(--radius-card)] p-5 sm:p-7">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[var(--border-strong)] bg-[var(--neon-soft)] text-[var(--neon)] shadow-[var(--glow-sm)]">
                  {renderLeadershipIcon(item.icon)}
                </div>
                <div className="min-w-0">
                  <h4 className="font-display text-[clamp(1.125rem,0.95rem+0.9vw,1.5rem)] leading-snug font-bold text-[var(--text)]">
                    {item.role}
                  </h4>
                  <p className="mt-0.5 text-sm font-medium text-[var(--text-muted)] sm:text-base">
                    {item.committee}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 sm:flex-col sm:items-end sm:text-right">
                <p className="font-mono-tech text-xs font-medium tracking-wider text-[var(--neon)] uppercase sm:text-sm">
                  {item.event} · {item.institution}
                </p>
                <span className="font-mono-tech inline-flex items-center rounded-full border border-[var(--border-strong)] bg-[var(--neon-soft)] px-3 py-1 text-xs text-[var(--text)]">
                  {item.period}
                </span>
              </div>
            </div>

            <div
              aria-hidden="true"
              className="my-4 h-px w-full bg-[linear-gradient(to_right,var(--border-strong),transparent)]"
            />

            <p className="max-w-prose text-sm leading-relaxed text-[var(--text)]/90 sm:text-base">
              {item.summary}
            </p>
          </article>
        </ExperienceReveal>
      ))}

      {resumePositions.length > 0 ? (
        <div className="grid gap-4 md:grid-cols-3">
          {resumePositions.map((position) => (
            <ExperienceReveal key={position.id}>
              <article className="glass glass-hover hud-corners flex h-full flex-col justify-between rounded-[var(--radius-card)] p-4 sm:p-5">
                <div>
                  <h4 className="font-display text-sm leading-snug font-semibold text-[var(--text)] sm:text-base">
                    {position.title}
                  </h4>
                  <p className="mt-1.5 text-sm text-[var(--text-muted)]">{position.organization}</p>
                </div>
                <p className="font-mono-tech mt-3 text-xs tracking-wider text-[var(--neon)] uppercase">
                  {position.period}
                </p>
              </article>
            </ExperienceReveal>
          ))}
        </div>
      ) : null}
    </div>
  );
}
