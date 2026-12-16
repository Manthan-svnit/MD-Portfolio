import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const SNAPSHOT_FILE = path.join(ROOT, "src", "data", "codingStatsSnapshot.ts");
const USER_AGENT = "md-portfolio-stats (+http://localhost:3000)";
const MS_PER_DAY = 86_400_000;

const LEETCODE_QUERY = `
  query($username: String!) {
    matchedUser(username: $username) {
      username
      profile { ranking }
      submitStatsGlobal { acSubmissionNum { difficulty count } }
    }
    allQuestionsCount { difficulty count }
    userContestRanking(username: $username) {
      rating
      globalRanking
      attendedContestsCount
      topPercentage
    }
  }
`;

function parseIsoDayUtc(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  return Date.UTC(y, (m || 1) - 1, d || 1);
}

function formatUtcDay(ms) {
  const dt = new Date(ms);
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, "0")}-${String(dt.getUTCDate()).padStart(2, "0")}`;
}

function computeStreaks(days, todayIso) {
  const map = new Map();
  for (const d of days) map.set(d.date, Math.max(0, d.count));
  const sorted = [...map.keys()].sort();
  let longest = 0;
  let run = 0;
  let prev = null;
  for (const dt of sorted) {
    const ms = parseIsoDayUtc(dt);
    if ((map.get(dt) ?? 0) > 0) {
      run = prev !== null && ms - prev === MS_PER_DAY ? run + 1 : 1;
      if (run > longest) longest = run;
    } else {
      run = 0;
    }
    prev = ms;
  }
  const todayMs = parseIsoDayUtc(todayIso);
  const todayCount = map.get(todayIso) ?? 0;
  const yesterdayCount = map.get(formatUtcDay(todayMs - MS_PER_DAY)) ?? 0;
  let cursor = todayCount > 0 ? todayMs : yesterdayCount > 0 ? todayMs - MS_PER_DAY : -1;
  let current = 0;
  while (cursor > 0) {
    if ((map.get(formatUtcDay(cursor)) ?? 0) <= 0) break;
    current += 1;
    cursor -= MS_PER_DAY;
  }
  return { currentStreak: current, longestStreak: longest };
}

function readAttr(tag, attrName) {
  const needle = `${attrName}="`;
  const idx = tag.indexOf(needle);
  if (idx === -1) return null;
  const start = idx + needle.length;
  const end = tag.indexOf('"', start);
  return end === -1 ? null : tag.slice(start, end);
}

function parseTooltipCount(text) {
  const clean = text.trim();
  if (clean.startsWith("No contributions")) return 0;
  const idx = clean.indexOf(" contribution");
  if (idx <= 0) return null;
  const num = clean.slice(0, idx).replace(/,/g, "").trim();
  return /^\d+$/.test(num) ? Number(num) : null;
}

function parseContributionsHtml(html, todayIso) {
  const tips = new Map();
  let t = 0;
  while (t < html.length) {
    const s = html.indexOf("<tool-tip", t);
    if (s === -1) break;
    const g = html.indexOf(">", s);
    const c = html.indexOf("</tool-tip>", g);
    if (g === -1 || c === -1) break;
    const forId = readAttr(html.slice(s, g + 1), "for");
    const cnt = parseTooltipCount(html.slice(g + 1, c));
    if (forId && cnt !== null) tips.set(forId, cnt);
    t = c + 11;
  }

  const days = [];
  let p = 0;
  while (p < html.length) {
    const s = html.indexOf("<td", p);
    if (s === -1) break;
    const e = html.indexOf(">", s);
    if (e === -1) break;
    const tag = html.slice(s, e + 1);
    if (tag.includes("ContributionCalendar-day")) {
      const date = readAttr(tag, "data-date");
      const rawLevel = readAttr(tag, "data-level");
      const id = readAttr(tag, "id");
      if (date && /^\d{4}-\d{2}-\d{2}$/.test(date)) {
        const level = rawLevel !== null && /^[0-4]$/.test(rawLevel) ? Number(rawLevel) : 0;
        const count = (id && tips.get(id)) ?? 0;
        days.push({ date, count, level });
      }
    }
    p = e + 1;
  }
  if (days.length === 0) return null;
  days.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  const total = days.reduce((acc, d) => acc + d.count, 0);
  const { currentStreak, longestStreak } = computeStreaks(days, todayIso);
  const weeks = [];
  let wk = [];
  for (const d of days) {
    if (new Date(parseIsoDayUtc(d.date)).getUTCDay() === 0 && wk.length > 0) {
      weeks.push(wk);
      wk = [];
    }
    wk.push(d);
  }
  if (wk.length > 0) weeks.push(wk);
  return { weeks, total, currentStreak, longestStreak };
}

async function fetchLeetCode(username, fetchedAt) {
  try {
    const res = await fetch("https://leetcode.com/graphql", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Referer: "https://leetcode.com",
        Origin: "https://leetcode.com",
        "User-Agent": USER_AGENT,
      },
      body: JSON.stringify({ query: LEETCODE_QUERY, variables: { username } }),
      redirect: "error",
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) return null;
    const json = await res.json();
    const mu = json?.data?.matchedUser;
    if (!mu?.submitStatsGlobal?.acSubmissionNum) return null;
    const byDiff = new Map(
      mu.submitStatsGlobal.acSubmissionNum.map((x) => [x.difficulty.toLowerCase(), x.count]),
    );
    const total = byDiff.get("all");
    const easy = byDiff.get("easy");
    const medium = byDiff.get("medium");
    const hard = byDiff.get("hard");
    if ([total, easy, medium, hard].some((v) => typeof v !== "number")) return null;

    let totals = null;
    if (Array.isArray(json?.data?.allQuestionsCount)) {
      const qm = new Map(
        json.data.allQuestionsCount.map((x) => [x.difficulty.toLowerCase(), x.count]),
      );
      const qe = qm.get("easy");
      const qmd = qm.get("medium");
      const qh = qm.get("hard");
      if (qe > 0 && qmd > 0 && qh > 0) totals = { easy: qe, medium: qmd, hard: qh };
    }
    const ranking = mu.profile?.ranking > 0 ? mu.profile.ranking : null;
    const uc = json?.data?.userContestRanking;
    const contest =
      uc && uc.attendedContestsCount > 0
        ? { rating: Math.round(uc.rating), attended: uc.attendedContestsCount }
        : null;
    return { total, easy, medium, hard, totals, ranking, contest, fetchedAt };
  } catch (e) {
    console.warn("[stats:snapshot] leetcode failed:", e.message);
    return null;
  }
}

async function fetchGitHub(username, fetchedAt) {
  try {
    const profRes = await fetch(`https://api.github.com/users/${username}`, {
      headers: {
        "User-Agent": USER_AGENT,
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
      },
      redirect: "error",
      signal: AbortSignal.timeout(6000),
    });
    if (!profRes.ok) return null;
    const prof = await profRes.json();
    const htmlRes = await fetch(`https://github.com/users/${username}/contributions`, {
      headers: { "User-Agent": USER_AGENT },
      redirect: "error",
      signal: AbortSignal.timeout(6000),
    });
    if (!htmlRes.ok) return null;
    const cal = parseContributionsHtml(await htmlRes.text(), fetchedAt.slice(0, 10));
    if (!cal) return null;
    return {
      weeks: cal.weeks,
      total: cal.total,
      currentStreak: cal.currentStreak,
      longestStreak: cal.longestStreak,
      publicRepos: prof.public_repos ?? 0,
      followers: prof.followers ?? 0,
      fetchedAt,
    };
  } catch (e) {
    console.warn("[stats:snapshot] github failed:", e.message);
    return null;
  }
}

async function main() {
  const capturedAt = new Date().toISOString();
  const [github, leetcode] = await Promise.all([
    fetchGitHub("Manthan-svnit", capturedAt),
    fetchLeetCode("Manthan_2106", capturedAt),
  ]);

  const out = `import type { CodingStatsSnapshot } from "@/types";\n\nexport const codingStatsSnapshot: CodingStatsSnapshot = ${JSON.stringify(
    { capturedAt: github || leetcode ? capturedAt : null, github, leetcode },
    null,
    2,
  )};\n`;

  fs.writeFileSync(SNAPSHOT_FILE, out, "utf8");
  try {
    execSync(`npx prettier --write "${SNAPSHOT_FILE}"`, { cwd: ROOT, stdio: "ignore" });
  } catch {}
  console.log(
    `Snapshot written: github=${github ? `${github.total} contributions` : "null"}, leetcode=${leetcode ? `${leetcode.total} solved` : "null"}`,
  );
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
