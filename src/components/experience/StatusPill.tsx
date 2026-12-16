import { AlertTriangle, Clock, Radio, Terminal } from "lucide-react";
import { cn } from "@/lib/utils";
import type { StatsSourceStatus } from "@/types";

export interface StatusPillProps {
  status: StatsSourceStatus;
  updatedAt: string | null;
}

const UTC_DATE_FORMATTER = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

function formatUtcDate(isoString: string | null): string | null {
  if (!isoString) {
    return null;
  }
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return null;
  }
  return UTC_DATE_FORMATTER.format(date);
}

const statusStyles: Record<StatsSourceStatus, { badgeClass: string; label: string }> = {
  LIVE: {
    badgeClass: "border-[var(--success)]/45 bg-[var(--success-soft)] text-[var(--success)]",
    label: "LIVE",
  },
  CACHED: {
    badgeClass: "border-[var(--border-strong)] bg-[var(--neon-soft)] text-[var(--neon)]",
    label: "CACHED",
  },
  SNAPSHOT: {
    badgeClass: "border-[var(--border-strong)] bg-[var(--surface)] text-[var(--text)]",
    label: "SNAPSHOT",
  },
  UNAVAILABLE: {
    badgeClass: "border-[var(--danger)]/45 bg-[var(--danger-soft)] text-[var(--danger)]",
    label: "UNAVAILABLE",
  },
};

function renderStatusIcon(status: StatsSourceStatus) {
  switch (status) {
    case "LIVE":
      return (
        <>
          <span
            aria-hidden="true"
            className="exp-live-dot h-2 w-2 rounded-full bg-[var(--success)]"
          />
          <Radio className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        </>
      );
    case "CACHED":
      return <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
    case "SNAPSHOT":
      return <Terminal className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
    case "UNAVAILABLE":
      return <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
  }
}

/**
 * Server-formatted data provenance pill showing status icon, text label, and UTC date.
 */
export function StatusPill({ status, updatedAt }: StatusPillProps) {
  const formattedDate = formatUtcDate(updatedAt);
  const config = statusStyles[status];

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span
        className={cn(
          "exp-status-pill font-mono-tech inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium tracking-wider",
          config.badgeClass,
        )}
      >
        {renderStatusIcon(status)}
        <span>{config.label}</span>
      </span>
      {formattedDate ? (
        <span className="font-mono-tech text-xs text-[var(--text-muted)]">
          UPDATED {formattedDate} UTC
        </span>
      ) : null}
    </div>
  );
}
