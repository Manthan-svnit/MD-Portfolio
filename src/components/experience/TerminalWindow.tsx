import type { ReactNode } from "react";
import { ExternalLink } from "lucide-react";
import { NeonButton } from "@/components/ui/NeonButton";
import { getUsableUrl } from "@/lib/url";
import { cn } from "@/lib/utils";
import type { StatsSourceStatus } from "@/types";
import { StatusPill } from "./StatusPill";

export interface TerminalWindowProps {
  windowTitle: string;
  username: string;
  profileUrl: string;
  profileAriaLabel: string;
  status: StatsSourceStatus;
  updatedAt: string | null;
  minHeightClass?: string;
  className?: string;
  children: ReactNode;
}

/**
 * Shared futuristic terminal-style glass card frame for algorithmic stat modules.
 */
export function TerminalWindow({
  windowTitle,
  username,
  profileUrl,
  profileAriaLabel,
  status,
  updatedAt,
  minHeightClass,
  className,
  children,
}: TerminalWindowProps) {
  const usableUrl = getUsableUrl(profileUrl);

  return (
    <div
      className={cn(
        "glass glass-hover hud-corners flex h-full flex-col overflow-hidden rounded-[var(--radius-card)]",
        minHeightClass,
        className,
      )}
    >
      <div className="flex items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--surface-strong)] px-3 py-3 sm:px-4">
        <div className="flex min-w-0 items-center gap-2 sm:gap-2.5">
          <span aria-hidden="true" className="flex shrink-0 items-center gap-1 sm:gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[var(--danger)]/80 sm:h-2.5 sm:w-2.5" />
            <span className="h-2 w-2 rounded-full bg-[var(--neon)]/80 sm:h-2.5 sm:w-2.5" />
            <span className="h-2 w-2 rounded-full bg-[var(--success)]/80 sm:h-2.5 sm:w-2.5" />
          </span>
          <span className="font-mono-tech truncate text-[11px] font-semibold tracking-wider text-[var(--text)] uppercase sm:text-xs">
            {windowTitle}
          </span>
        </div>
        <span className="font-mono-tech shrink-0 text-[11px] text-[var(--neon)] sm:text-xs">
          @{username}
        </span>
      </div>

      <div className="flex flex-1 flex-col justify-between p-4 sm:p-5">{children}</div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] bg-[var(--surface-strong)]/60 px-4 py-3">
        <StatusPill status={status} updatedAt={updatedAt} />
        {usableUrl ? (
          <NeonButton
            variant="outline"
            size="sm"
            href={usableUrl}
            external
            aria-label={profileAriaLabel}
            className="font-mono-tech shrink-0 text-xs tracking-wider"
            iconRight={<ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />}
          >
            VISIT_PROFILE
          </NeonButton>
        ) : null}
      </div>
    </div>
  );
}
