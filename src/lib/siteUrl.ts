const FALLBACK_SITE_URL = "http://localhost:3000";
const GLOBAL_WARN_KEY = "__mdPortfolioSiteUrlBuildWarned";

function parseRawOrigin(raw: string | undefined): URL | null {
  const trimmed = raw?.trim() ?? "";
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    return new URL(parsed.origin);
  } catch {
    return null;
  }
}

/**
 * Returns true when NEXT_PUBLIC_SITE_URL is unset, invalid, or points to localhost/127.0.0.1.
 */
export function isLocalSiteUrl(): boolean {
  const parsed = parseRawOrigin(process.env.NEXT_PUBLIC_SITE_URL);
  if (!parsed) return true;
  const host = parsed.hostname.toLowerCase();
  return host === "localhost" || host === "127.0.0.1" || host === "::1";
}

/**
 * Emits a single build-time warning when building for production without a public site URL.
 */
export function warnIfLocalSiteUrl(): void {
  const g = globalThis as Record<string, unknown>;
  if (!g[GLOBAL_WARN_KEY] && isLocalSiteUrl()) {
    g[GLOBAL_WARN_KEY] = true;
    console.warn(
      "NEXT_PUBLIC_SITE_URL is not set to a public URL; canonical, sitemap and share links will point to localhost",
    );
  }
}

/**
 * Returns the canonical site origin URL with no trailing slash path,
 * falling back to http://localhost:3000 when unset or invalid.
 */
export function getSiteUrl(): URL {
  const parsed = parseRawOrigin(process.env.NEXT_PUBLIC_SITE_URL);
  return parsed ?? new URL(FALLBACK_SITE_URL);
}
