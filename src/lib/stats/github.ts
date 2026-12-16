// SERVER-ONLY: never import this module from any client component.

import { z } from "zod";
import { codingStatsSnapshot } from "@/data/codingStatsSnapshot";
import { assertValidCodingUsername, coding } from "@/data/site";
import { fetchTextWithLimits, withStatsCache } from "@/lib/stats/cache";
import type { GitHubContributionDay, GitHubStats, StatsLoadResult } from "@/types";

if (typeof window !== "undefined") {
  throw new Error("src/lib/stats/github.ts must only execute on the server");
}

z.config({ jitless: true });

const GITHUB_API_BASE = "https://api.github.com";
const GITHUB_GRAPHQL_URL = "https://api.github.com/graphql";
const GITHUB_CONTRIB_BASE = "https://github.com/users";
const MS_PER_DAY = 86_400_000;

const GITHUB_CALENDAR_QUERY = `
  query($login: String!) {
    user(login: $login) {
      contributionsCollection {
        contributionCalendar {
          totalContributions
          weeks {
            contributionDays {
              date
              contributionCount
            }
          }
        }
      }
    }
  }
`;

const githubUserSchema = z.object({
  public_repos: z.number().int().min(0),
  followers: z.number().int().min(0),
});

const githubGraphqlSchema = z.object({
  data: z.object({
    user: z
      .object({
        contributionsCollection: z.object({
          contributionCalendar: z.object({
            totalContributions: z.number().int().min(0),
            weeks: z.array(
              z.object({
                contributionDays: z.array(
                  z.object({
                    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
                    contributionCount: z.number().int().min(0),
                  }),
                ),
              }),
            ),
          }),
        }),
      })
      .nullable(),
  }),
});

function parseIsoDayUtc(iso: string): number {
  const [y, m, d] = iso.split("-").map(Number);
  return Date.UTC(y, (m || 1) - 1, d || 1);
}

function formatUtcDay(ms: number): string {
  const dt = new Date(ms);
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const d = String(dt.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/**
 * Derives quartile intensity level (0..4) relative to sorted non-zero contribution counts.
 */
export function deriveHeatLevel(count: number, sortedNonZero: number[]): 0 | 1 | 2 | 3 | 4 {
  if (count <= 0 || sortedNonZero.length === 0) return 0;
  const maxVal = sortedNonZero[sortedNonZero.length - 1];
  if (maxVal <= 0) return 0;
  const q1 = sortedNonZero[Math.floor((sortedNonZero.length - 1) * 0.25)];
  const q2 = sortedNonZero[Math.floor((sortedNonZero.length - 1) * 0.5)];
  const q3 = sortedNonZero[Math.floor((sortedNonZero.length - 1) * 0.75)];
  if (count <= q1) return 1;
  if (count <= q2) return 2;
  if (count <= q3) return 3;
  return 4;
}

/**
 * Computes longest and current contribution streaks from chronological day entries.
 * Rule for `currentStreak`: counts contiguous active days (count > 0) backward from
 * `todayIso`, OR starting from `yesterdayIso` when `todayIso` has 0 contributions yet
 * (so an ongoing streak does not vanish before today's first commit).
 */
export function computeGitHubStreaks(
  days: readonly { date: string; count: number }[],
  todayIso: string = new Date().toISOString().slice(0, 10),
): { currentStreak: number; longestStreak: number } {
  if (days.length === 0) return { currentStreak: 0, longestStreak: 0 };

  const countByDate = new Map<string, number>();
  for (const d of days) {
    countByDate.set(d.date, Math.max(0, d.count));
  }

  const sortedDates = [...countByDate.keys()].sort();
  let longestStreak = 0;
  let run = 0;
  let prevMs: number | null = null;

  for (const date of sortedDates) {
    const count = countByDate.get(date) ?? 0;
    const ms = parseIsoDayUtc(date);
    if (count > 0) {
      if (prevMs !== null && ms - prevMs === MS_PER_DAY) {
        run += 1;
      } else {
        run = 1;
      }
      if (run > longestStreak) longestStreak = run;
    } else {
      run = 0;
    }
    prevMs = ms;
  }

  const todayMs = parseIsoDayUtc(todayIso);
  const yesterdayIso = formatUtcDay(todayMs - MS_PER_DAY);
  const todayCount = countByDate.get(todayIso) ?? 0;
  const yesterdayCount = countByDate.get(yesterdayIso) ?? 0;

  let cursorMs = todayCount > 0 ? todayMs : yesterdayCount > 0 ? todayMs - MS_PER_DAY : -1;
  let currentStreak = 0;
  while (cursorMs > 0) {
    const key = formatUtcDay(cursorMs);
    const c = countByDate.get(key) ?? 0;
    if (c <= 0) break;
    currentStreak += 1;
    cursorMs -= MS_PER_DAY;
  }

  return { currentStreak, longestStreak };
}

function readAttr(tag: string, attrName: string): string | null {
  const needle = `${attrName}="`;
  const idx = tag.indexOf(needle);
  if (idx === -1) return null;
  const start = idx + needle.length;
  const end = tag.indexOf('"', start);
  if (end === -1 || end - start > 120) return null;
  return tag.slice(start, end);
}

function parseTooltipCount(text: string): number | null {
  const clean = text.trim();
  if (!clean) return null;
  if (clean.startsWith("No contributions")) return 0;
  const spaceIdx = clean.indexOf(" contribution");
  if (spaceIdx <= 0) return null;
  const numToken = clean.slice(0, spaceIdx).replace(/,/g, "").trim();
  if (!/^\d+$/.test(numToken)) return null;
  return Number(numToken);
}

/**
 * Bounded O(n) parser for GitHub's public `/users/{username}/contributions` HTML fragment.
 * Reads `data-date`, `data-level`, and `id` from `ContributionCalendar-day` `<td>` tags,
 * matches `<tool-tip for="ID">` counts safely without nested regexes, and ignores `<script>` blocks.
 */
export function parseGitHubContributionsHtml(
  html: string,
  todayIso: string = new Date().toISOString().slice(0, 10),
): {
  weeks: GitHubContributionDay[][];
  total: number;
  currentStreak: number;
  longestStreak: number;
} | null {
  if (!html || html.length > 1024 * 1024) return null;

  // Strip script elements via bounded indexOf pass so hostile payloads in scripts are ignored
  let cleanHtml = "";
  let pos = 0;
  while (pos < html.length) {
    const scriptStart = html.indexOf("<script", pos);
    if (scriptStart === -1) {
      cleanHtml += html.slice(pos);
      break;
    }
    cleanHtml += html.slice(pos, scriptStart);
    const scriptEnd = html.indexOf("</script>", scriptStart);
    if (scriptEnd === -1) break;
    pos = scriptEnd + 9;
  }

  const tooltipCounts = new Map<string, number>();
  let tipCursor = 0;
  while (tipCursor < cleanHtml.length) {
    const start = cleanHtml.indexOf("<tool-tip", tipCursor);
    if (start === -1) break;
    const tagEnd = cleanHtml.indexOf(">", start);
    if (tagEnd === -1) break;
    const closeTag = cleanHtml.indexOf("</tool-tip>", tagEnd);
    if (closeTag === -1) break;

    const openTag = cleanHtml.slice(start, tagEnd + 1);
    const forId = readAttr(openTag, "for");
    const bodyText = cleanHtml.slice(tagEnd + 1, closeTag);
    if (forId) {
      const parsedCount = parseTooltipCount(bodyText);
      if (parsedCount !== null) {
        tooltipCounts.set(forId, parsedCount);
      }
    }
    tipCursor = closeTag + 11;
  }

  const days: GitHubContributionDay[] = [];
  let tdCursor = 0;
  while (tdCursor < cleanHtml.length) {
    const start = cleanHtml.indexOf("<td", tdCursor);
    if (start === -1) break;
    const end = cleanHtml.indexOf(">", start);
    if (end === -1) break;

    const tag = cleanHtml.slice(start, end + 1);
    if (tag.includes("ContributionCalendar-day")) {
      const date = readAttr(tag, "data-date");
      const rawLevel = readAttr(tag, "data-level");
      const id = readAttr(tag, "id");

      if (date && /^\d{4}-\d{2}-\d{2}$/.test(date)) {
        const parsedLevel = rawLevel !== null && /^[0-4]$/.test(rawLevel) ? Number(rawLevel) : 0;
        const count = id ? (tooltipCounts.get(id) ?? 0) : 0;
        days.push({
          date,
          count,
          level: parsedLevel as 0 | 1 | 2 | 3 | 4,
        });
      }
    }
    tdCursor = end + 1;
  }

  if (days.length === 0) return null;

  days.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));

  let total = 0;
  for (const day of days) {
    total += day.count;
  }

  const { currentStreak, longestStreak } = computeGitHubStreaks(days, todayIso);

  // Align days into 7-day Sunday..Saturday weeks using day-of-week offsets
  const weeks: GitHubContributionDay[][] = [];
  let currentWeek: GitHubContributionDay[] = [];
  for (const day of days) {
    const weekday = new Date(parseIsoDayUtc(day.date)).getUTCDay();
    if (weekday === 0 && currentWeek.length > 0) {
      weeks.push(currentWeek);
      currentWeek = [];
    }
    currentWeek.push(day);
  }
  if (currentWeek.length > 0) {
    weeks.push(currentWeek);
  }

  return { weeks, total, currentStreak, longestStreak };
}

export function normalizeGitHubGraphqlCalendar(
  rawJson: unknown,
  publicRepos: number,
  followers: number,
  fetchedAt: string = new Date().toISOString(),
): GitHubStats | null {
  const parsed = githubGraphqlSchema.safeParse(rawJson);
  if (!parsed.success || !parsed.data.data.user) return null;

  const cal = parsed.data.data.user.contributionsCollection.contributionCalendar;
  const flatDays = cal.weeks.flatMap((w) =>
    w.contributionDays.map((d) => ({ date: d.date, count: d.contributionCount })),
  );
  const nonZero = flatDays
    .map((d) => d.count)
    .filter((c) => c > 0)
    .sort((a, b) => a - b);

  const weeks: GitHubContributionDay[][] = cal.weeks.map((w) =>
    w.contributionDays.map((d) => ({
      date: d.date,
      count: d.contributionCount,
      level: deriveHeatLevel(d.contributionCount, nonZero),
    })),
  );

  const { currentStreak, longestStreak } = computeGitHubStreaks(flatDays, fetchedAt.slice(0, 10));

  return {
    weeks,
    total: cal.totalContributions,
    currentStreak,
    longestStreak,
    publicRepos,
    followers,
    fetchedAt,
  };
}

export function getGitHubFixture(): GitHubStats {
  const todayMs = parseIsoDayUtc(new Date().toISOString().slice(0, 10));
  const totalDays = 52 * 7;
  const startMs = todayMs - (totalDays - 1) * MS_PER_DAY;
  const days: GitHubContributionDay[] = [];

  for (let i = 0; i < totalDays; i += 1) {
    const ms = startMs + i * MS_PER_DAY;
    const date = formatUtcDay(ms);
    const pattern = (i * 7 + (i % 5)) % 11;
    const count = pattern < 4 ? 0 : pattern < 7 ? 1 : pattern < 9 ? 3 : 6;
    const level = (count === 0 ? 0 : count === 1 ? 1 : count <= 3 ? 2 : 4) as 0 | 1 | 2 | 3 | 4;
    days.push({ date, count, level });
  }

  const weeks: GitHubContributionDay[][] = [];
  for (let w = 0; w < 52; w += 1) {
    weeks.push(days.slice(w * 7, w * 7 + 7));
  }

  const total = days.reduce((sum, d) => sum + d.count, 0);
  const { currentStreak, longestStreak } = computeGitHubStreaks(days, formatUtcDay(todayMs));

  return {
    weeks,
    total,
    currentStreak,
    longestStreak,
    publicRepos: 11,
    followers: 16,
    fetchedAt: new Date().toISOString(),
  };
}

async function fetchGitHubUpstream(username: string): Promise<GitHubStats | null> {
  const cleanUser = assertValidCodingUsername(username, "github");
  const token = process.env.GITHUB_TOKEN?.trim() || "";
  const fetchedAt = new Date().toISOString();

  try {
    const apiHeaders: Record<string, string> = {
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
    };
    if (token) {
      apiHeaders.Authorization = `Bearer ${token}`;
    }

    const profileRes = await fetchTextWithLimits(`${GITHUB_API_BASE}/users/${cleanUser}`, {
      method: "GET",
      headers: apiHeaders,
    });

    if (!profileRes.ok) {
      console.warn(`[stats] github profile fail status=${profileRes.status}`);
      return null;
    }

    let profileJson: unknown;
    try {
      profileJson = JSON.parse(profileRes.text);
    } catch {
      console.warn("[stats] github profile fail reason=invalid_json");
      return null;
    }

    const parsedProfile = githubUserSchema.safeParse(profileJson);
    if (!parsedProfile.success) {
      console.warn("[stats] github profile fail reason=invalid_shape");
      return null;
    }

    const { public_repos: publicRepos, followers } = parsedProfile.data;

    if (token) {
      const gqlRes = await fetchTextWithLimits(GITHUB_GRAPHQL_URL, {
        method: "POST",
        headers: {
          ...apiHeaders,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          query: GITHUB_CALENDAR_QUERY,
          variables: { login: cleanUser },
        }),
      });

      if (gqlRes.ok) {
        try {
          const gqlJson = JSON.parse(gqlRes.text);
          const normalised = normalizeGitHubGraphqlCalendar(
            gqlJson,
            publicRepos,
            followers,
            fetchedAt,
          );
          if (normalised) return normalised;
        } catch {
          console.warn("[stats] github graphql fail reason=invalid_json");
        }
      } else {
        console.warn(`[stats] github graphql fail status=${gqlRes.status}`);
      }
      return null;
    }

    // Public HTML contribution calendar fallback (no token)
    const htmlRes = await fetchTextWithLimits(`${GITHUB_CONTRIB_BASE}/${cleanUser}/contributions`, {
      method: "GET",
    });

    if (!htmlRes.ok) {
      console.warn(`[stats] github contributions fail status=${htmlRes.status}`);
      return null;
    }

    const cal = parseGitHubContributionsHtml(htmlRes.text, fetchedAt.slice(0, 10));
    if (!cal) {
      console.warn("[stats] github contributions fail reason=parse_failed");
      return null;
    }

    return {
      weeks: cal.weeks,
      total: cal.total,
      currentStreak: cal.currentStreak,
      longestStreak: cal.longestStreak,
      publicRepos,
      followers,
      fetchedAt,
    };
  } catch (err) {
    const label = err instanceof Error && err.name === "AbortError" ? "timeout" : "fetch_error";
    console.warn(`[stats] github fail reason=${label}`);
    return null;
  }
}

/**
 * Fetches server-only GitHub profile + contribution calendar stats with TTL cache,
 * stale-while-revalidate, and snapshot/unavailable fallbacks.
 */
export async function getGitHubStats(
  username: string = coding.github.username,
): Promise<StatsLoadResult<GitHubStats>> {
  const cleanUser = assertValidCodingUsername(username, "github");
  return withStatsCache<GitHubStats>({
    key: `github:${cleanUser}`,
    provider: "github",
    fetcher: () => fetchGitHubUpstream(cleanUser),
    snapshot: codingStatsSnapshot.github,
    snapshotCapturedAt: codingStatsSnapshot.capturedAt,
    fixture: getGitHubFixture,
    getFetchedAt: (item) => item.fetchedAt,
  });
}
