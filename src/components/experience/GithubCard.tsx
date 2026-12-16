import { coding } from "@/data/site";
import { getGitHubStats } from "@/lib/stats/github";
import { Heatmap } from "./Heatmap";
import { TerminalWindow } from "./TerminalWindow";

const NUMBER_FORMATTER = new Intl.NumberFormat("en-US");

interface StatTile {
  label: string;
  sublabel?: string;
  value: string;
  accent?: boolean;
}

/**
 * Server-rendered GitHub activity card featuring summary metrics and contribution heatmap.
 */
export async function GithubCard() {
  const result = await getGitHubStats(coding.github.username);
  const data = result.data;

  const statTiles: StatTile[] = data
    ? [
        {
          label: "TOTAL CONTRIBUTIONS",
          sublabel: "(last year)",
          value: NUMBER_FORMATTER.format(data.total),
          accent: true,
        },
        {
          label: "CURRENT STREAK",
          value: `${NUMBER_FORMATTER.format(data.currentStreak)}d`,
        },
        {
          label: "LONGEST STREAK",
          value: `${NUMBER_FORMATTER.format(data.longestStreak)}d`,
        },
        {
          label: "PUBLIC REPOS",
          value: NUMBER_FORMATTER.format(data.publicRepos),
        },
        {
          label: "FOLLOWERS",
          value: NUMBER_FORMATTER.format(data.followers),
        },
      ]
    : [];

  return (
    <TerminalWindow
      windowTitle="GITHUB_ACTIVITY.SYS"
      username={coding.github.username}
      profileUrl={coding.github.url}
      profileAriaLabel="Open my GitHub profile (opens in a new tab)"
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
        <div className="flex flex-1 flex-col justify-between">
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
            {statTiles.map((tile) => (
              <div
                key={tile.label}
                className="flex flex-col justify-between rounded-lg border border-[var(--border)] bg-[var(--surface-strong)]/60 p-3"
              >
                <div>
                  <p className="font-mono-tech text-[11px] leading-tight tracking-wider text-[var(--text-muted)] uppercase">
                    {tile.label}
                  </p>
                  {tile.sublabel ? (
                    <p className="font-mono-tech text-[10px] leading-tight text-[var(--text-muted)]">
                      {tile.sublabel}
                    </p>
                  ) : null}
                </div>
                <p
                  className={
                    tile.accent
                      ? "font-display mt-2 text-xl font-bold text-[var(--neon)] sm:text-2xl"
                      : "font-display mt-2 text-xl font-bold text-[var(--text)] sm:text-2xl"
                  }
                >
                  {tile.value}
                </p>
              </div>
            ))}
          </div>

          <Heatmap weeks={data.weeks} total={data.total} />
        </div>
      )}
    </TerminalWindow>
  );
}

/**
 * Fixed-height loading skeleton matching GithubCard dimensions to keep CLS at 0.
 */
export function GithubCardSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading GitHub activity"
      className="glass hud-corners flex h-full min-h-[380px] flex-col overflow-hidden rounded-[var(--radius-card)] lg:min-h-[410px]"
    >
      <div className="flex items-center justify-between border-b border-[var(--border)] bg-[var(--surface-strong)] px-4 py-3">
        <span className="font-mono-tech text-xs font-semibold tracking-wider text-[var(--text-muted)] uppercase">
          GITHUB_ACTIVITY.SYS
        </span>
        <div className="exp-skeleton h-3 w-24 rounded" />
      </div>

      <div className="flex flex-1 flex-col justify-between p-4 sm:p-5">
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
          {Array.from({ length: 5 }).map((_, idx) => (
            <div
              key={idx}
              className="rounded-lg border border-[var(--border)] bg-[var(--surface-strong)]/60 p-3"
            >
              <div className="exp-skeleton h-3 w-full rounded" />
              <div className="exp-skeleton mt-4 h-7 w-12 rounded" />
            </div>
          ))}
        </div>

        <div className="mt-4 space-y-2.5">
          <div className="exp-skeleton h-28 w-full rounded-md" />
          <div className="flex items-center justify-between">
            <div className="exp-skeleton h-3 w-40 rounded" />
            <div className="exp-skeleton h-3 w-24 rounded" />
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-[var(--border)] bg-[var(--surface-strong)]/60 px-4 py-3">
        <div className="exp-skeleton h-6 w-28 rounded-full" />
        <div className="exp-skeleton h-11 w-32 rounded-lg" />
      </div>
    </div>
  );
}
