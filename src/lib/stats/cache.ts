// SERVER-ONLY: never import this module from any client component.

import { getSiteUrl } from "@/lib/siteUrl";
import type { StatsLoadResult } from "@/types";

if (typeof window !== "undefined") {
  throw new Error("src/lib/stats/cache.ts must only execute on the server");
}

export const STATS_FRESH_TTL_MS = 3600 * 1000; // 1 hour
export const STATS_LIVE_WINDOW_MS = 6 * 3600 * 1000; // 6 hours
export const STATS_FAILURE_BACKOFF_MS = 5 * 60 * 1000; // 5 minutes
export const STATS_FETCH_TIMEOUT_MS = 6000; // 6 seconds
export const STATS_MAX_BODY_BYTES = 1024 * 1024; // 1 MB

const ALLOWED_STATS_HOSTS = new Set(["leetcode.com", "api.github.com", "github.com"]);

export type CodingStatsMode = "live" | "fixture" | "fail";

interface CacheSlot<T> {
  data: T;
  fetchedAtMs: number;
  lastFailureAtMs: number;
  inFlight: Promise<T | null> | null;
}

interface GlobalStatsStore {
  slots: Map<string, CacheSlot<unknown>>;
  upstreamCalls: Record<string, number>;
  warnedProdMode: boolean;
}

const GLOBAL_STORE_KEY = "__mdPortfolioCodingStatsCache";

function getGlobalStore(): GlobalStatsStore {
  const g = globalThis as Record<string, unknown>;
  if (!g[GLOBAL_STORE_KEY]) {
    g[GLOBAL_STORE_KEY] = {
      slots: new Map<string, CacheSlot<unknown>>(),
      upstreamCalls: {},
      warnedProdMode: false,
    } satisfies GlobalStatsStore;
  }
  return g[GLOBAL_STORE_KEY] as GlobalStatsStore;
}

/**
 * Resets in-memory stats cache and counters (for unit tests only).
 */
export function resetStatsCacheForTesting(): void {
  const store = getGlobalStore();
  store.slots.clear();
  store.upstreamCalls = {};
}

/**
 * Returns per-provider upstream request counts (for dev/test verification).
 */
export function getUpstreamCallCounts(): Record<string, number> {
  return { ...getGlobalStore().upstreamCalls };
}

/**
 * Validates that an upstream URL belongs strictly to the allowlisted HTTPS hosts.
 */
export function buildSafeStatsUrl(urlString: string): string {
  const parsed = new URL(urlString);
  if (parsed.protocol !== "https:" || !ALLOWED_STATS_HOSTS.has(parsed.hostname.toLowerCase())) {
    throw new Error(`Disallowed upstream stats host: ${parsed.hostname}`);
  }
  return parsed.toString();
}

/**
 * Resolves `CODING_STATS_MODE` in development and ignores it in production builds.
 */
export function getCodingStatsMode(): CodingStatsMode {
  const raw = process.env.CODING_STATS_MODE?.trim().toLowerCase() ?? "";
  if (process.env.NODE_ENV === "production") {
    if (raw.length > 0 && !getGlobalStore().warnedProdMode) {
      getGlobalStore().warnedProdMode = true;
      console.warn("[stats] coding_stats_mode_ignored_in_production");
    }
    return "live";
  }
  if (raw === "fixture" || raw === "fail") {
    return raw;
  }
  return "live";
}

function getStatsUserAgent(): string {
  const origin = getSiteUrl().origin;
  return `md-portfolio-stats (+${origin})`;
}

/**
 * Fetches an allowlisted HTTPS resource with timeout, `redirect: "error"`, User-Agent,
 * and a strict 1 MB response byte cap.
 */
export async function fetchTextWithLimits(
  urlString: string,
  init?: Omit<RequestInit, "redirect" | "signal">,
): Promise<{ status: number; ok: boolean; contentType: string; text: string }> {
  const safeUrl = buildSafeStatsUrl(urlString);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), STATS_FETCH_TIMEOUT_MS);

  try {
    const headers = new Headers(init?.headers);
    if (!headers.has("User-Agent")) {
      headers.set("User-Agent", getStatsUserAgent());
    }

    const res = await fetch(safeUrl, {
      ...init,
      headers,
      cache: "no-store",
      redirect: "error",
      signal: controller.signal,
    });

    const contentLength = res.headers.get("content-length");
    if (contentLength) {
      const declared = Number(contentLength);
      if (Number.isFinite(declared) && declared > STATS_MAX_BODY_BYTES) {
        await res.body?.cancel();
        throw new Error(`Response exceeded ${STATS_MAX_BODY_BYTES} byte limit`);
      }
    }

    const reader = res.body?.getReader();
    let text = "";
    if (reader) {
      const decoder = new TextDecoder();
      let totalBytes = 0;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          totalBytes += value.byteLength;
          if (totalBytes > STATS_MAX_BODY_BYTES) {
            await reader.cancel();
            throw new Error(`Response exceeded ${STATS_MAX_BODY_BYTES} byte limit`);
          }
          text += decoder.decode(value, { stream: true });
        }
      }
      text += decoder.decode();
    } else {
      text = await res.text();
      if (Buffer.byteLength(text, "utf8") > STATS_MAX_BODY_BYTES) {
        throw new Error(`Response exceeded ${STATS_MAX_BODY_BYTES} byte limit`);
      }
    }

    return {
      status: res.status,
      ok: res.ok,
      contentType: res.headers.get("content-type") ?? "",
      text,
    };
  } finally {
    clearTimeout(timer);
  }
}

export interface CacheResolutionOptions<T> {
  key: string;
  provider: string;
  fetcher: () => Promise<T | null>;
  snapshot: T | null;
  snapshotCapturedAt: string | null;
  fixture?: () => T;
  getFetchedAt: (item: T) => string;
  nowMs?: () => number;
}

function resolveFreshStatus(fetchedAtMs: number, now: number): "LIVE" | "CACHED" {
  return now - fetchedAtMs <= STATS_LIVE_WINDOW_MS ? "LIVE" : "CACHED";
}

/**
 * Resolves stats with module-level `globalThis` TTL caching (3600s),
 * in-flight de-duplication, stale-while-revalidate, 5-minute failure backoff,
 * snapshot fallback, and `CODING_STATS_MODE` dev switch.
 */
export async function withStatsCache<T>(
  opts: CacheResolutionOptions<T>,
): Promise<StatsLoadResult<T>> {
  const nowFn = opts.nowMs ?? (() => Date.now());
  const now = nowFn();
  const mode = getCodingStatsMode();

  // Optional dev-only delay for streaming TTFB tests (ignored in production)
  if (process.env.NODE_ENV !== "production") {
    const delayMs = Number(process.env.CODING_STATS_TEST_DELAY_MS ?? "0");
    if (Number.isFinite(delayMs) && delayMs > 0) {
      await new Promise((r) => setTimeout(r, Math.min(delayMs, 10_000)));
    }
  }

  if (mode === "fixture" && opts.fixture) {
    const data = opts.fixture();
    return { status: "LIVE", data, updatedAt: opts.getFetchedAt(data) };
  }

  if (mode === "fail") {
    if (opts.snapshot && opts.snapshotCapturedAt) {
      return { status: "SNAPSHOT", data: opts.snapshot, updatedAt: opts.snapshotCapturedAt };
    }
    return { status: "UNAVAILABLE", data: null, updatedAt: null };
  }

  const store = getGlobalStore();
  let slot = store.slots.get(opts.key) as CacheSlot<T> | undefined;

  const runFetch = (): Promise<T | null> => {
    if (slot?.inFlight) {
      return slot.inFlight;
    }

    const promise = (async () => {
      store.upstreamCalls[opts.provider] = (store.upstreamCalls[opts.provider] ?? 0) + 1;
      try {
        const result = await opts.fetcher();
        const doneNow = nowFn();
        if (result !== null) {
          const parsedFetchedMs = Date.parse(opts.getFetchedAt(result));
          const updatedSlot: CacheSlot<T> = {
            data: result,
            fetchedAtMs: Number.isFinite(parsedFetchedMs) ? parsedFetchedMs : doneNow,
            lastFailureAtMs: 0,
            inFlight: null,
          };
          store.slots.set(opts.key, updatedSlot as CacheSlot<unknown>);
          slot = updatedSlot;
          if (process.env.NODE_ENV !== "production") {
            console.info(`[stats] ${opts.provider} ok calls=${store.upstreamCalls[opts.provider]}`);
          }
          return result;
        }
        if (slot) {
          slot.lastFailureAtMs = doneNow;
          slot.inFlight = null;
        } else {
          store.slots.set(opts.key, {
            data: null as unknown as T,
            fetchedAtMs: 0,
            lastFailureAtMs: doneNow,
            inFlight: null,
          });
        }
        return null;
      } catch {
        const failNow = nowFn();
        if (slot) {
          slot.lastFailureAtMs = failNow;
          slot.inFlight = null;
        } else {
          store.slots.set(opts.key, {
            data: null as unknown as T,
            fetchedAtMs: 0,
            lastFailureAtMs: failNow,
            inFlight: null,
          });
        }
        return null;
      }
    })();

    if (slot) {
      slot.inFlight = promise;
    } else {
      slot = {
        data: null as unknown as T,
        fetchedAtMs: 0,
        lastFailureAtMs: 0,
        inFlight: promise,
      };
      store.slots.set(opts.key, slot as CacheSlot<unknown>);
    }

    return promise;
  };

  if (slot && slot.fetchedAtMs > 0 && slot.data !== null) {
    const ageMs = now - slot.fetchedAtMs;
    const inBackoff =
      slot.lastFailureAtMs > 0 && now - slot.lastFailureAtMs < STATS_FAILURE_BACKOFF_MS;

    if (ageMs >= STATS_FRESH_TTL_MS && !inBackoff && !slot.inFlight) {
      // Stale-while-revalidate: return stale immediately and refresh in background
      void runFetch();
    }

    return {
      status: resolveFreshStatus(slot.fetchedAtMs, now),
      data: slot.data,
      updatedAt: opts.getFetchedAt(slot.data),
    };
  }

  const inFailureBackoff =
    slot !== undefined &&
    slot.lastFailureAtMs > 0 &&
    now - slot.lastFailureAtMs < STATS_FAILURE_BACKOFF_MS;

  if (!inFailureBackoff) {
    const fetched = await runFetch();
    if (fetched !== null) {
      const doneNow = nowFn();
      const fetchedMs = Date.parse(opts.getFetchedAt(fetched));
      return {
        status: resolveFreshStatus(Number.isFinite(fetchedMs) ? fetchedMs : doneNow, doneNow),
        data: fetched,
        updatedAt: opts.getFetchedAt(fetched),
      };
    }
  }

  if (opts.snapshot && opts.snapshotCapturedAt) {
    return { status: "SNAPSHOT", data: opts.snapshot, updatedAt: opts.snapshotCapturedAt };
  }

  return { status: "UNAVAILABLE", data: null, updatedAt: null };
}
