import { cn } from "@/lib/utils";
import type { GitHubContributionDay } from "@/types";
import { HeatmapHoverReadout } from "./HeatmapHoverReadout";

export interface HeatmapProps {
  weeks: GitHubContributionDay[][];
  total: number;
}

const MONTH_FORMATTER = new Intl.DateTimeFormat("en-US", {
  month: "short",
  timeZone: "UTC",
});

const DAY_DATE_FORMATTER = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

function formatUtcDay(dateStr: string): string {
  const parsed = new Date(`${dateStr}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) {
    return dateStr;
  }
  return DAY_DATE_FORMATTER.format(parsed);
}

function getMonthShort(dateStr: string): string {
  const parsed = new Date(`${dateStr}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) {
    return "";
  }
  return MONTH_FORMATTER.format(parsed);
}

function formatDayReadout(day: GitHubContributionDay): string {
  const dateLabel = formatUtcDay(day.date);
  const unit = day.count === 1 ? "contribution" : "contributions";
  return `${dateLabel}: ${day.count} ${unit}`;
}

interface WeekMonthMeta {
  desktopLabel: string | null;
  mobileStartLabel: string | null;
}

function computeWeekLabels(
  weeks: GitHubContributionDay[][],
  mobileStartIndex: number,
): WeekMonthMeta[] {
  let prevDesktopMonth = -1;
  let lastDesktopLabelIdx = -10;

  return weeks.map((week, idx) => {
    const firstDay = week[0];
    if (!firstDay) {
      return { desktopLabel: null, mobileStartLabel: null };
    }

    // Prefer labeling the column where day 1..7 of a new month lands, or the very first column.
    let targetDay = firstDay;
    for (const day of week) {
      const parsed = new Date(`${day.date}T00:00:00Z`);
      if (!Number.isNaN(parsed.getTime()) && parsed.getUTCDate() <= 7) {
        const month = parsed.getUTCMonth();
        if (month !== prevDesktopMonth) {
          targetDay = day;
          break;
        }
      }
    }

    const parsedTarget = new Date(`${targetDay.date}T00:00:00Z`);
    if (Number.isNaN(parsedTarget.getTime())) {
      return { desktopLabel: null, mobileStartLabel: null };
    }

    const monthIndex = parsedTarget.getUTCMonth();
    let desktopLabel: string | null = null;
    if (monthIndex !== prevDesktopMonth) {
      prevDesktopMonth = monthIndex;
      const isTruncatedOpeningMonth = idx === 0 && parsedTarget.getUTCDate() > 10;
      // Avoid collision near start or overflow past right edge of last 2 partial columns.
      if (!isTruncatedOpeningMonth && idx - lastDesktopLabelIdx >= 3 && idx <= weeks.length - 3) {
        desktopLabel = getMonthShort(targetDay.date);
        lastDesktopLabelIdx = idx;
      }
    }

    let mobileStartLabel: string | null = null;
    if (idx === mobileStartIndex && !desktopLabel) {
      const nextDesktop =
        idx + 1 < weeks.length && weeks[idx + 1]?.[0]
          ? getMonthShort(weeks[idx + 1][0].date)
          : null;
      const startMonth = getMonthShort(firstDay.date);
      if (startMonth && startMonth !== nextDesktop) {
        mobileStartLabel = startMonth;
      }
    }

    return { desktopLabel, mobileStartLabel };
  });
}

const HEAT_CLASSES: Record<0 | 1 | 2 | 3 | 4, string> = {
  0: "exp-heat-0",
  1: "exp-heat-1",
  2: "exp-heat-2",
  3: "exp-heat-3",
  4: "exp-heat-4",
};

/**
 * Server-rendered GitHub contribution heatmap.
 * Shows the last 22 weeks below 640px and all weeks from 640px up without horizontal overflow.
 */
export function Heatmap({ weeks, total }: HeatmapProps) {
  if (weeks.length === 0) {
    return (
      <p className="font-mono-tech mt-4 text-xs text-[var(--text-muted)]">
        Contribution calendar unavailable.
      </p>
    );
  }

  let peakDay: GitHubContributionDay | null = null;
  for (const week of weeks) {
    for (const day of week) {
      if (!peakDay || day.count > peakDay.count) {
        peakDay = day;
      }
    }
  }

  const peakSummary =
    peakDay && peakDay.count > 0
      ? `, highest day ${peakDay.count} on ${formatUtcDay(peakDay.date)}`
      : "";
  const containerAriaLabel = `${total} contributions in the last year${peakSummary}`;

  const mobileWeekCount = 22;
  const mobileStartIndex = Math.max(0, weeks.length - mobileWeekCount);
  const weekLabels = computeWeekLabels(weeks, mobileStartIndex);

  return (
    <div className="mt-4">
      <HeatmapHoverReadout defaultText="Hover a day to inspect contributions">
        <div
          role="img"
          aria-label={containerAriaLabel}
          className="grid w-full auto-cols-[minmax(0,1fr)] grid-flow-col gap-[2px] sm:gap-[1.5px] xl:gap-[2.5px]"
        >
          {weeks.map((week, weekIdx) => {
            const isOlderWeek = weekIdx < mobileStartIndex;
            const labels = weekLabels[weekIdx];
            const weekKey = week[0]?.date ?? `week-${weekIdx}`;

            return (
              <div
                key={weekKey}
                aria-hidden="true"
                className={cn(
                  isOlderWeek ? "hidden sm:grid" : "grid",
                  "grid-rows-[1rem_1fr] gap-1.5",
                )}
              >
                <div className="relative h-4 overflow-visible">
                  {labels?.desktopLabel ? (
                    <span className="font-mono-tech pointer-events-none absolute top-0 left-0 text-[11px] leading-none whitespace-nowrap text-[var(--text-muted)]">
                      {labels.desktopLabel}
                    </span>
                  ) : null}
                  {labels?.mobileStartLabel ? (
                    <span className="font-mono-tech pointer-events-none absolute top-0 left-0 text-[11px] leading-none whitespace-nowrap text-[var(--text-muted)] sm:hidden">
                      {labels.mobileStartLabel}
                    </span>
                  ) : null}
                </div>

                <div className="grid grid-rows-7 gap-[2px] sm:gap-[1.5px] xl:gap-[2.5px]">
                  {week.map((day) => (
                    <div
                      key={day.date}
                      data-heat-label={formatDayReadout(day)}
                      className={cn(
                        "exp-heat-cell aspect-square w-full rounded-[2px]",
                        HEAT_CLASSES[day.level],
                      )}
                    />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </HeatmapHoverReadout>

      <div
        aria-hidden="true"
        className="font-mono-tech mt-2.5 flex items-center justify-end gap-1.5 text-xs text-[var(--text-muted)]"
      >
        <span>Less</span>
        <span className="flex items-center gap-1">
          {([0, 1, 2, 3, 4] as const).map((level) => (
            <span
              key={level}
              className={cn(
                "exp-heat-cell inline-block h-3 w-3 rounded-[2px]",
                HEAT_CLASSES[level],
              )}
            />
          ))}
        </span>
        <span>More</span>
      </div>
    </div>
  );
}
