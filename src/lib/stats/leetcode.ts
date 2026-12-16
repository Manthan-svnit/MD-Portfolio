// SERVER-ONLY: never import this module from any client component.

import { z } from "zod";
import { codingStatsSnapshot } from "@/data/codingStatsSnapshot";
import { assertValidCodingUsername, coding } from "@/data/site";
import { fetchTextWithLimits, withStatsCache } from "@/lib/stats/cache";
import type { LeetCodeStats, StatsLoadResult } from "@/types";

if (typeof window !== "undefined") {
  throw new Error("src/lib/stats/leetcode.ts must only execute on the server");
}

z.config({ jitless: true });

const LEETCODE_GRAPHQL_URL = "https://leetcode.com/graphql";
const LEETCODE_QUERY = `
  query($username: String!) {
    matchedUser(username: $username) {
      username
      profile {
        ranking
      }
      submitStatsGlobal {
        acSubmissionNum {
          difficulty
          count
        }
      }
    }
    allQuestionsCount {
      difficulty
      count
    }
    userContestRanking(username: $username) {
      rating
      globalRanking
      attendedContestsCount
      topPercentage
    }
  }
`;

const difficultyItemSchema = z.object({
  difficulty: z.string(),
  count: z.number().int().min(0),
});

const leetCodeGraphqlSchema = z.object({
  data: z.object({
    matchedUser: z
      .object({
        username: z.string(),
        profile: z
          .object({
            ranking: z.number().int().nullable().optional(),
          })
          .nullable()
          .optional(),
        submitStatsGlobal: z
          .object({
            acSubmissionNum: z.array(difficultyItemSchema),
          })
          .nullable(),
      })
      .nullable(),
    allQuestionsCount: z.array(difficultyItemSchema).nullable().optional(),
    userContestRanking: z
      .object({
        rating: z.number().finite(),
        globalRanking: z.number().int().nullable().optional(),
        attendedContestsCount: z.number().int().min(0),
        topPercentage: z.number().nullable().optional(),
      })
      .nullable()
      .optional(),
  }),
});

function readDifficultyMap(items: Array<{ difficulty: string; count: number }>) {
  const map = new Map<string, number>();
  for (const item of items) {
    map.set(item.difficulty.toLowerCase(), item.count);
  }
  const total = map.get("all");
  const easy = map.get("easy");
  const medium = map.get("medium");
  const hard = map.get("hard");
  if (total === undefined || easy === undefined || medium === undefined || hard === undefined) {
    return null;
  }
  return { total, easy, medium, hard };
}

/**
 * Validates and normalises a parsed LeetCode GraphQL JSON response.
 * Returns `null` when `matchedUser` is null or required breakdown fields are missing.
 */
export function normalizeLeetCodeResponse(
  rawJson: unknown,
  fetchedAt: string = new Date().toISOString(),
): LeetCodeStats | null {
  const parsed = leetCodeGraphqlSchema.safeParse(rawJson);
  if (!parsed.success) return null;

  const { matchedUser, allQuestionsCount, userContestRanking } = parsed.data.data;
  if (!matchedUser || !matchedUser.submitStatsGlobal) {
    return null;
  }

  const solved = readDifficultyMap(matchedUser.submitStatsGlobal.acSubmissionNum);
  if (!solved) return null;

  let totals: LeetCodeStats["totals"] = null;
  if (allQuestionsCount && allQuestionsCount.length > 0) {
    const qMap = readDifficultyMap(allQuestionsCount);
    if (qMap && qMap.easy > 0 && qMap.medium > 0 && qMap.hard > 0) {
      totals = { easy: qMap.easy, medium: qMap.medium, hard: qMap.hard };
    }
  }

  const rawRanking = matchedUser.profile?.ranking ?? null;
  const ranking = rawRanking !== null && rawRanking > 0 ? rawRanking : null;

  const contest =
    userContestRanking && userContestRanking.attendedContestsCount > 0
      ? {
          rating: Math.round(userContestRanking.rating),
          attended: userContestRanking.attendedContestsCount,
        }
      : null;

  return {
    total: solved.total,
    easy: solved.easy,
    medium: solved.medium,
    hard: solved.hard,
    totals,
    ranking,
    contest,
    fetchedAt,
  };
}

export function getLeetCodeFixture(): LeetCodeStats {
  return {
    total: 188,
    easy: 96,
    medium: 88,
    hard: 4,
    totals: { easy: 980, medium: 2162, hard: 1001 },
    ranking: 963640,
    contest: null,
    fetchedAt: new Date().toISOString(),
  };
}

async function fetchLeetCodeUpstream(username: string): Promise<LeetCodeStats | null> {
  const cleanUser = assertValidCodingUsername(username, "leetcode");
  try {
    const res = await fetchTextWithLimits(LEETCODE_GRAPHQL_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Referer: "https://leetcode.com",
        Origin: "https://leetcode.com",
      },
      body: JSON.stringify({
        query: LEETCODE_QUERY,
        variables: { username: cleanUser },
      }),
    });

    if (!res.ok) {
      console.warn(`[stats] leetcode fail status=${res.status}`);
      return null;
    }

    if (!res.contentType.toLowerCase().includes("application/json")) {
      console.warn("[stats] leetcode fail reason=non_json");
      return null;
    }

    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(res.text);
    } catch {
      console.warn("[stats] leetcode fail reason=invalid_json");
      return null;
    }

    const normalised = normalizeLeetCodeResponse(parsedJson);
    if (!normalised) {
      console.warn("[stats] leetcode fail reason=invalid_shape");
      return null;
    }
    return normalised;
  } catch (err) {
    const label = err instanceof Error && err.name === "AbortError" ? "timeout" : "fetch_error";
    console.warn(`[stats] leetcode fail reason=${label}`);
    return null;
  }
}

/**
 * Fetches server-only LeetCode statistics with TTL cache, stale-while-revalidate,
 * and snapshot/unavailable fallbacks.
 */
export async function getLeetCodeStats(
  username: string = coding.leetcode.username,
): Promise<StatsLoadResult<LeetCodeStats>> {
  const cleanUser = assertValidCodingUsername(username, "leetcode");
  return withStatsCache<LeetCodeStats>({
    key: `leetcode:${cleanUser}`,
    provider: "leetcode",
    fetcher: () => fetchLeetCodeUpstream(cleanUser),
    snapshot: codingStatsSnapshot.leetcode,
    snapshotCapturedAt: codingStatsSnapshot.capturedAt,
    fixture: getLeetCodeFixture,
    getFetchedAt: (item) => item.fetchedAt,
  });
}
