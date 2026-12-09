/**
 * Returns true if the URL is null/empty or contains common placeholder tokens.
 */
export function isPlaceholderUrl(url?: string | null): boolean {
  if (!url || !url.trim()) return true;
  const lower = url.toLowerCase();
  return lower.includes("your-") || lower.includes("example") || lower.includes("todo");
}

/**
 * Returns true only if `url` parses cleanly and uses the `https:` or `http:` protocol.
 */
export function isSafeHttpUrl(url?: string | null): boolean {
  if (!url || !url.trim()) return false;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

/**
 * Returns a trimmed URL only when it is both non-placeholder and safe HTTP(S); otherwise null.
 */
export function getUsableUrl(url?: string | null): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (isPlaceholderUrl(trimmed) || !isSafeHttpUrl(trimmed)) {
    return null;
  }
  return trimmed;
}

/**
 * Returns true only if `url` parses cleanly, uses `https:`, points to `github.com`
 * or `www.github.com`, and contains at least two non-empty path segments (owner/repo).
 */
export function isGithubRepoUrl(url?: string | null): boolean {
  if (!url || !url.trim()) return false;
  try {
    const parsed = new URL(url.trim());
    if (parsed.protocol !== "https:") return false;
    const host = parsed.hostname.toLowerCase();
    if (host !== "github.com" && host !== "www.github.com") return false;
    const segments = parsed.pathname.split("/").filter(Boolean);
    return segments.length >= 2;
  } catch {
    return false;
  }
}

/**
 * Returns a trimmed URL only when it passes `getUsableUrl` and `isGithubRepoUrl`; otherwise null.
 */
export function getUsableRepoUrl(url?: string | null): string | null {
  const usable = getUsableUrl(url);
  return usable && isGithubRepoUrl(usable) ? usable : null;
}
