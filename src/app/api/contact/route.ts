import { getContactConfig } from "@/lib/env";
import { buildContactEmail, sendContactEmail } from "@/lib/mailer";
import { defaultRateLimiter, getClientIp, hashKey } from "@/lib/rateLimit";
import { verifyTurnstile } from "@/lib/turnstile";
import { validateContact } from "@/lib/validation";
import type { ContactApiResponse } from "@/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = 16_384;
const ONE_MINUTE_MS = 60_000;
const TEN_MINUTES_MS = 10 * ONE_MINUTE_MS;
const ONE_HOUR_MS = 60 * ONE_MINUTE_MS;
const ONE_DAY_MS = 24 * ONE_HOUR_MS;

const DEV_ALLOWED_ORIGINS = ["http://localhost:3000", "http://127.0.0.1:3000"] as const;

function logEvent(event: string, extra?: Record<string, string | number>): void {
  if (!extra) {
    console.info(`[contact] ${event}`);
    return;
  }
  const pairs = Object.entries(extra)
    .map(([k, v]) => `${k}=${v}`)
    .join(" ");
  console.info(`[contact] ${event} ${pairs}`);
}

function jsonResponse(
  status: number,
  body: ContactApiResponse,
  extraHeaders?: Record<string, string>,
): Response {
  const headers = new Headers({
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    "Content-Type": "application/json; charset=utf-8",
    Vary: "Origin",
    ...extraHeaders,
  });

  return new Response(JSON.stringify(body), { status, headers });
}

function isAllowedOrigin(originHeader: string | null, configuredSiteUrl: string): boolean {
  if (!originHeader) return false;
  const trimmed = originHeader.trim();
  if (!trimmed) return false;

  let parsedOrigin: string;
  try {
    const parsed = new URL(trimmed);
    if (parsed.pathname !== "/" || parsed.search || parsed.hash) {
      return false;
    }
    parsedOrigin = parsed.origin;
  } catch {
    return false;
  }

  // Exact scheme + host + port comparison (no substring matching)
  if (parsedOrigin !== trimmed) {
    return false;
  }

  const allowed = new Set<string>([configuredSiteUrl]);
  if (process.env.NODE_ENV !== "production") {
    for (const devOrigin of DEV_ALLOWED_ORIGINS) {
      allowed.add(devOrigin);
    }
  }

  return allowed.has(parsedOrigin);
}

function methodNotAllowed(): Response {
  return jsonResponse(405, { ok: false, code: "server" }, { Allow: "POST" });
}

export async function GET(): Promise<Response> {
  return methodNotAllowed();
}

export async function PUT(): Promise<Response> {
  return methodNotAllowed();
}

export async function PATCH(): Promise<Response> {
  return methodNotAllowed();
}

export async function DELETE(): Promise<Response> {
  return methodNotAllowed();
}

export async function OPTIONS(): Promise<Response> {
  return methodNotAllowed();
}

export async function POST(request: Request): Promise<Response> {
  try {
    // 1. Config check
    const configResult = getContactConfig();
    if (!configResult.ok) {
      return jsonResponse(501, { ok: false, code: "disabled" });
    }
    const { config } = configResult;

    // 2. Origin + Sec-Fetch-Site check (same-origin CSRF protection)
    const secFetchSite = request.headers.get("sec-fetch-site")?.trim().toLowerCase();
    if (secFetchSite === "cross-site" || secFetchSite === "same-site") {
      return jsonResponse(403, { ok: false, code: "server" });
    }

    if (!isAllowedOrigin(request.headers.get("origin"), config.siteUrl)) {
      return jsonResponse(403, { ok: false, code: "server" });
    }

    // 3. Content-Type & payload size limit (header + actual byte count)
    const contentType = request.headers.get("content-type")?.trim().toLowerCase() ?? "";
    if (!contentType.startsWith("application/json")) {
      return jsonResponse(415, { ok: false, code: "server" });
    }

    const contentLengthHeader = request.headers.get("content-length");
    if (contentLengthHeader !== null) {
      const parsedLength = Number(contentLengthHeader.trim());
      if (!Number.isFinite(parsedLength) || parsedLength < 0 || parsedLength > MAX_BODY_BYTES) {
        return jsonResponse(413, { ok: false, code: "server" });
      }
    }

    const rawText = await request.text();
    const actualBytes = Buffer.byteLength(rawText, "utf8");
    if (actualBytes > MAX_BODY_BYTES) {
      return jsonResponse(413, { ok: false, code: "server" });
    }

    // 4. Stage 1 rate limit (attempts per IP hash before JSON parsing)
    const clientIp = getClientIp(request.headers, config.trustProxy);
    const ipHash = hashKey(clientIp, config.salt);
    const ipLogPrefix = ipHash.slice(0, 8);

    const attemptCheck = defaultRateLimiter.check(`attempt:${ipHash}`, {
      limit: 20,
      windowMs: TEN_MINUTES_MS,
    });
    if (!attemptCheck.allowed) {
      logEvent("rate_limited", { rule: "attempt", ip: ipLogPrefix });
      return jsonResponse(
        429,
        { ok: false, code: "rate_limited", retryAfterSeconds: attemptCheck.retryAfterSeconds },
        { "Retry-After": String(attemptCheck.retryAfterSeconds) },
      );
    }

    // 5. Parse JSON body (must be a plain object)
    let rawJson: unknown;
    try {
      rawJson = JSON.parse(rawText);
    } catch {
      return jsonResponse(400, { ok: false, code: "validation" });
    }

    if (typeof rawJson !== "object" || rawJson === null || Array.isArray(rawJson)) {
      return jsonResponse(400, { ok: false, code: "validation" });
    }

    const rawObj = rawJson as Record<string, unknown>;

    // 6. Honeypot trap (runs before schema validation)
    if (typeof rawObj.website === "string" && rawObj.website.length > 0) {
      logEvent("honeypot", { ip: ipLogPrefix });
      return jsonResponse(200, { ok: true });
    }

    // 7. Too-fast submission silent drop
    if (
      typeof rawObj.elapsedMs === "number" &&
      Number.isFinite(rawObj.elapsedMs) &&
      rawObj.elapsedMs > 0 &&
      rawObj.elapsedMs < 1200
    ) {
      logEvent("too_fast", { ip: ipLogPrefix, elapsedMs: Math.round(rawObj.elapsedMs) });
      return jsonResponse(200, { ok: true });
    }

    // 8. Shared validation & normalization (strictly use normalized output afterward)
    const validation = validateContact(rawObj);
    if (!validation.ok) {
      return jsonResponse(400, {
        ok: false,
        code: "validation",
        errors: validation.errors,
      });
    }
    const { data } = validation;

    // 9. Stage 2 rate limits (consumed before Turnstile/Resend)
    const emailHash = hashKey(data.email, config.salt);
    const stage2Checks = [
      {
        rule: "ip",
        res: defaultRateLimiter.check(`send:ip:${ipHash}`, {
          limit: 3,
          windowMs: TEN_MINUTES_MS,
        }),
      },
      {
        rule: "ip-day",
        res: defaultRateLimiter.check(`send:ip-day:${ipHash}`, {
          limit: 10,
          windowMs: ONE_DAY_MS,
        }),
      },
      {
        rule: "email",
        res: defaultRateLimiter.check(`send:email:${emailHash}`, {
          limit: 3,
          windowMs: ONE_HOUR_MS,
        }),
      },
      {
        rule: "global",
        res: defaultRateLimiter.check("send:global", {
          limit: 40,
          windowMs: ONE_HOUR_MS,
        }),
      },
    ];

    const blocked = stage2Checks.filter((item) => !item.res.allowed);
    if (blocked.length > 0) {
      const maxRetryAfter = Math.max(...blocked.map((item) => item.res.retryAfterSeconds));
      const firedRule = blocked[0]!.rule;
      logEvent("rate_limited", { rule: firedRule, ip: ipLogPrefix });
      return jsonResponse(
        429,
        { ok: false, code: "rate_limited", retryAfterSeconds: maxRetryAfter },
        { "Retry-After": String(maxRetryAfter) },
      );
    }

    // 10. Turnstile verification (fail closed when secret is configured)
    if (config.turnstileSecret) {
      const tsStatus = await verifyTurnstile(data.captchaToken, config.turnstileSecret, clientIp);
      if (tsStatus !== "ok") {
        logEvent(tsStatus === "unavailable" ? "captcha_unavailable" : "captcha_failed", {
          ip: ipLogPrefix,
        });
        return jsonResponse(400, {
          ok: false,
          code: "captcha",
          message: "We couldn't verify you're human. Please try again.",
        });
      }
    }

    // 11. Build and send email
    const emailContent = buildContactEmail({
      name: data.name,
      email: data.email,
      message: data.message,
      sentAt: new Date(),
    });
    const sendOutcome = await sendContactEmail(config, emailContent, data.email);
    if (!sendOutcome.ok) {
      logEvent("send_failed", { ip: ipLogPrefix });
      return jsonResponse(500, { ok: false, code: "server" });
    }

    logEvent("sent", { ip: ipLogPrefix });
    return jsonResponse(200, { ok: true });
  } catch (error) {
    const errName = error instanceof Error ? error.name : "UnknownError";
    logEvent("unhandled", { error: errName });
    return jsonResponse(500, { ok: false, code: "server" });
  }
}
