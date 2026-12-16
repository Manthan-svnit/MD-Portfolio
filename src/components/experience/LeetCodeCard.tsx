import { AnimatedCounter } from "@/components/ui/AnimatedCounter";
import { coding } from "@/data/site";
import { getLeetCodeStats } from "@/lib/stats/leetcode";
import { TerminalWindow } from "./TerminalWindow";

const RANK_FORMATTER = new Intl.NumberFormat("en-US");

interface DifficultyRow {
  key: "easy" | "medium" | "hard";
  label: string;
  barClass: string;
  textClass: string;
}

const DIFFICULTY_ROWS: DifficultyRow[] = [
  {
    key: "easy",
    label: "EASY",
    barClass: "bg-[var(--success)]",
    textClass: "text-[var(--success)]",
  },
  {
    key: "medium",
    label: "MEDIUM",
    barClass: "bg-[var(--neon)]",
    textClass: "text-[var(--neon)]",
  },
  {
    key: "hard",
    label: "HARD",
    barClass: "bg-[var(--danger)]",
    textClass: "text-[var(--danger)]",
  },
];

/**
 * Server-rendered LeetCode algorithmic statistics card wrapped in TerminalWindow.
 */
export async function LeetCodeCard() {
  const result = await getLeetCodeStats(coding.leetcode.username);
  const data = result.data;

  return (
    <TerminalWindow
      windowTitle="LEETCODE_STATS.SYS"
      username={coding.leetcode.username}
      profileUrl={coding.leetcode.url}
      profileAriaLabel="Open my LeetCode profile (opens in a new tab)"
      status={result.status}
      updatedAt={result.updatedAt}
      minHeightClass="min-h-[380px] lg:min-h-[410px]"
    >
      {data === null ? (
        <div className="flex flex-1 items-center justify-center py-8 text-center">
          <p className="max-w-xs text-sm text-[var(--text-muted)]">
            Live stats are unavailable right now.
          </p>
        </div>
      ) : (
        <div className="flex flex-1 flex-col justify-between gap-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <p className="font-mono-tech text-xs tracking-wider text-[var(--text-muted)] uppercase">
                TOTAL SOLVED
              </p>
              <div className="mt-1">
                <AnimatedCounter
                  value={data.total}
                  ariaLabel={`Total LeetCode problems solved: ${data.total}`}
                />
              </div>
            </div>

            {data.ranking !== null ? (
              <p className="font-mono-tech rounded-md border border-[var(--border)] bg-[var(--surface-strong)] px-2.5 py-1 text-xs text-[var(--text)]">
                RANK #{RANK_FORMATTER.format(data.ranking)}
              </p>
            ) : null}
          </div>

          <div className="space-y-3.5">
            {DIFFICULTY_ROWS.map((row) => {
              const count = data[row.key];
              const poolTotal = data.totals ? data.totals[row.key] : null;
              const denominator = poolTotal !== null && poolTotal > 0 ? poolTotal : data.total;
              const pct =
                denominator > 0 ? Math.max(0, Math.min(100, (count / denominator) * 100)) : 0;
              const titleCase = row.label.charAt(0) + row.label.slice(1).toLowerCase();

              return (
                <div key={row.key} className="space-y-1.5">
                  <div className="font-mono-tech flex items-center justify-between gap-2 text-xs">
                    <span className={row.textClass}>{row.label}</span>
                    <span className="text-[var(--text)]">
                      {count}
                      {poolTotal !== null ? (
                        <span className="text-[var(--text-muted)]"> / {poolTotal}</span>
                      ) : null}
                    </span>
                  </div>
                  <div
                    role="img"
                    aria-label={`${titleCase}: ${count} solved`}
                    className="h-2 w-full overflow-hidden rounded-full bg-[var(--border)]/60"
                  >
                    <div
                      className={`h-full rounded-full ${row.barClass}${count > 0 ? "min-w-[3px]" : ""}`}
                      style={{ width: `${pct.toFixed(2)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {data.contest !== null ? (
            <div className="font-mono-tech flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-3 text-xs">
              <span className="tracking-wider text-[var(--text-muted)] uppercase">
                CONTEST RATING
              </span>
              <span className="text-[var(--text)]">
                <strong className="font-display text-sm text-[var(--neon)]">
                  {Math.round(data.contest.rating)}
                </strong>{" "}
                <span className="text-[var(--text-muted)]">
                  ({data.contest.attended} {data.contest.attended === 1 ? "contest" : "contests"})
                </span>
              </span>
            </div>
          ) : (
            <div className="h-2" aria-hidden="true" />
          )}
        </div>
      )}
    </TerminalWindow>
  );
}

/**
 * Fixed-height loading skeleton matching LeetCodeCard dimensions to keep CLS at 0.
 */
export function LeetCodeCardSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading LeetCode statistics"
      className="glass hud-corners flex h-full min-h-[380px] flex-col overflow-hidden rounded-[var(--radius-card)] lg:min-h-[410px]"
    >
      <div className="flex items-center justify-between border-b border-[var(--border)] bg-[var(--surface-strong)] px-4 py-3">
        <span className="font-mono-tech text-xs font-semibold tracking-wider text-[var(--text-muted)] uppercase">
          LEETCODE_STATS.SYS
        </span>
        <div className="exp-skeleton h-3 w-20 rounded" />
      </div>

      <div className="flex flex-1 flex-col justify-between gap-5 p-4 sm:p-5">
        <div className="flex items-baseline justify-between gap-2">
          <div className="space-y-2">
            <div className="exp-skeleton h-3 w-24 rounded" />
            <div className="exp-skeleton h-9 w-20 rounded" />
          </div>
          <div className="exp-skeleton h-6 w-28 rounded-md" />
        </div>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <div className="exp-skeleton h-3 w-full rounded" />
            <div className="exp-skeleton h-2 w-full rounded-full" />
          </div>
          <div className="space-y-1.5">
            <div className="exp-skeleton h-3 w-full rounded" />
            <div className="exp-skeleton h-2 w-full rounded-full" />
          </div>
          <div className="space-y-1.5">
            <div className="exp-skeleton h-3 w-full rounded" />
            <div className="exp-skeleton h-2 w-full rounded-full" />
          </div>
        </div>

        <div className="h-2" aria-hidden="true" />
      </div>

      <div className="flex items-center justify-between border-t border-[var(--border)] bg-[var(--surface-strong)]/60 px-4 py-3">
        <div className="exp-skeleton h-6 w-28 rounded-full" />
        <div className="exp-skeleton h-11 w-32 rounded-lg" />
      </div>
    </div>
  );
}
