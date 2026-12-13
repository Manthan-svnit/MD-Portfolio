"use client";

import { Clock, Code2, Radio } from "lucide-react";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import type { ProjectStatus } from "@/lib/projectStatus";
import { cn } from "@/lib/utils";

export interface ProjectStatusPillProps {
  status: ProjectStatus;
  className?: string;
}

const STATUS_META: Record<
  ProjectStatus,
  {
    label: string;
    classes: string;
  }
> = {
  live: {
    label: "LIVE",
    classes:
      "border-[var(--success)]/50 bg-[var(--success-soft)] text-[var(--success)] shadow-[0_0_12px_var(--success-soft)]",
  },
  source: {
    label: "SOURCE AVAILABLE",
    classes: "border-[var(--border-strong)] bg-[var(--neon-soft)] text-[var(--neon)]",
  },
  soon: {
    label: "COMING SOON",
    classes: "border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)]",
  },
};

/**
 * Accessible status pill pairing distinct icons and labels with color so status is never conveyed by color alone.
 */
export function ProjectStatusPill({ status, className }: ProjectStatusPillProps) {
  const reducedMotion = useReducedMotion();
  const meta = STATUS_META[status];

  return (
    <span
      className={cn(
        "font-mono-tech inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold tracking-wider uppercase",
        meta.classes,
        className,
      )}
    >
      {status === "live" ? (
        <>
          <span
            aria-hidden="true"
            className={cn(
              "h-2 w-2 rounded-full bg-[var(--success)]",
              !reducedMotion && "animate-[live-dot-pulse_2s_ease-in-out_infinite]",
            )}
          />
          <Radio className="h-3 w-3 shrink-0" aria-hidden="true" />
        </>
      ) : status === "source" ? (
        <Code2 className="h-3 w-3 shrink-0" aria-hidden="true" />
      ) : (
        <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
      )}
      <span>{meta.label}</span>
    </span>
  );
}
