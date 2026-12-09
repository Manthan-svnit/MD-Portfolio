import { createHash } from "node:crypto";
import { isIP } from "node:net";

export interface RateLimitRule {
  limit: number;
  windowMs: number;
}

export interface RateLimitResult {
  allowed: boolean;
  retryAfterSeconds: number;
}

export interface RateLimiter {
  check(key: string, rule: RateLimitRule): RateLimitResult;
}

const MAX_KEYS = 5000;
const GLOBAL_STORE_KEY = "__mdPortfolioRateLimitStore";
const GLOBAL_WINDOW_KEY = "__mdPortfolioRateLimitWindows";

interface GlobalRateLimitContainer {
  [GLOBAL_STORE_KEY]?: Map<string, number[]>;
  [GLOBAL_WINDOW_KEY]?: Map<string, number>;
}

function getSharedMaps(): {
  timestampsMap: Map<string, number[]>;
  windowsMap: Map<string, number>;
} {
  const g = globalThis as GlobalRateLimitContainer;
  if (!g[GLOBAL_STORE_KEY]) {
    g[GLOBAL_STORE_KEY] = new Map<string, number[]>();
  }
  if (!g[GLOBAL_WINDOW_KEY]) {
    g[GLOBAL_WINDOW_KEY] = new Map<string, number>();
  }
  return {
    timestampsMap: g[GLOBAL_STORE_KEY]!,
    windowsMap: g[GLOBAL_WINDOW_KEY]!,
  };
}

/**
 * Sliding-window in-memory rate limiter backed by bounded global Maps so state
 * persists across dev hot reloads while limiting memory usage.
 */
export class SlidingWindowRateLimiter implements RateLimiter {
  private readonly store: Map<string, number[]>;
  private readonly keyWindows: Map<string, number>;
  private readonly nowFn: () => number;
  private readonly maxKeys: number;

  constructor(options?: { store?: Map<string, number[]>; nowFn?: () => number; maxKeys?: number }) {
    const shared = options?.store ? null : getSharedMaps();
    this.store = options?.store ?? shared!.timestampsMap;
    this.keyWindows = shared?.windowsMap ?? new Map<string, number>();
    this.nowFn = options?.nowFn ?? Date.now;
    this.maxKeys = options?.maxKeys ?? MAX_KEYS;
  }

  private evictIfNeeded(now: number, currentWindowMs: number): void {
    if (this.store.size < this.maxKeys) return;

    // 1) Drop expired keys first
    for (const [k, timestamps] of this.store.entries()) {
      const win = this.keyWindows.get(k) ?? currentWindowMs;
      const latest = timestamps[timestamps.length - 1] ?? 0;
      if (timestamps.length === 0 || latest <= now - win) {
        this.store.delete(k);
        this.keyWindows.delete(k);
      }
    }

    // 2) If still at or above limit, drop oldest entries in insertion order
    while (this.store.size >= this.maxKeys) {
      const oldestKey = this.store.keys().next().value;
      if (oldestKey === undefined) break;
      this.store.delete(oldestKey);
      this.keyWindows.delete(oldestKey);
    }
  }

  check(key: string, rule: RateLimitRule): RateLimitResult {
    const now = this.nowFn();
    const cutoff = now - rule.windowMs;

    const existing = this.store.get(key) ?? [];
    const active = existing.filter((ts) => ts > cutoff);

    if (active.length >= rule.limit) {
      const trimmed = active.slice(active.length - rule.limit);
      this.store.set(key, trimmed);
      this.keyWindows.set(key, rule.windowMs);
      const oldest = trimmed[0] ?? now;
      const retryAfterMs = Math.max(1000, oldest + rule.windowMs - now);
      return {
        allowed: false,
        retryAfterSeconds: Math.max(1, Math.ceil(retryAfterMs / 1000)),
      };
    }

    if (!this.store.has(key)) {
      this.evictIfNeeded(now, rule.windowMs);
    }

    const updated = [...active, now];
    const bounded =
      updated.length > rule.limit ? updated.slice(updated.length - rule.limit) : updated;

    this.store.set(key, bounded);
    this.keyWindows.set(key, rule.windowMs);

    return { allowed: true, retryAfterSeconds: 0 };
  }
}

export const defaultRateLimiter: RateLimiter = new SlidingWindowRateLimiter();

/**
 * Produces a fixed-length 32-hex-char keyed SHA-256 digest so raw IPs and emails
 * are never stored in memory or written to logs.
 */
export function hashKey(value: string, salt: string): string {
  return createHash("sha256").update(`${salt}:${value}`).digest("hex").slice(0, 32);
}

function normalizeCandidateIp(raw: string | null): string | null {
  if (!raw) return null;
  const first = raw.split(",")[0]?.trim() ?? "";
  if (!first) return null;
  return isIP(first) !== 0 ? first : null;
}

/**
 * Extracts and validates the client IP address only when running on Vercel
 * or behind an explicitly trusted reverse proxy.
 */
export function getClientIp(headers: Headers, trustProxy: boolean): string {
  const onVercel = Boolean(process.env.VERCEL);
  if (!onVercel && !trustProxy) {
    return "unknown";
  }

  const vercelIp = normalizeCandidateIp(headers.get("x-vercel-forwarded-for"));
  if (vercelIp) return vercelIp;

  const forwardedIp = normalizeCandidateIp(headers.get("x-forwarded-for"));
  if (forwardedIp) return forwardedIp;

  const realIp = normalizeCandidateIp(headers.get("x-real-ip"));
  if (realIp) return realIp;

  return "unknown";
}
