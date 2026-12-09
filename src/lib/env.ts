import { randomBytes } from "node:crypto";
import { z } from "zod";

export interface ContactConfig {
  resendApiKey: string;
  toEmail: string;
  fromEmail: string;
  siteUrl: string;
  turnstileSecret: string | null;
  dryRun: boolean;
  trustProxy: boolean;
  salt: string;
}

export type ContactConfigResult =
  { ok: true; config: ContactConfig } | { ok: false; missing: string[] };

const emailValidator = z.email();

const processSalt = randomBytes(32).toString("hex");
let cachedResult: ContactConfigResult | null = null;
let warnedNotOk = false;
let warnedDryRunInProd = false;

function hasCrLfOrControl(value: string): boolean {
  return /[\r\n\u0000-\u001f\u007f]/.test(value);
}

function isValidEmailAddress(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed || hasCrLfOrControl(trimmed)) return false;
  return emailValidator.safeParse(trimmed).success;
}

function isValidFromField(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed || hasCrLfOrControl(trimmed)) return false;

  const angleMatch = /^([^<>]+)<([^<>]+)>$/.exec(trimmed);
  if (angleMatch) {
    const displayName = angleMatch[1]?.trim() ?? "";
    const address = angleMatch[2]?.trim() ?? "";
    if (!displayName) return false;
    return emailValidator.safeParse(address).success;
  }

  return emailValidator.safeParse(trimmed).success;
}

function parseSiteOrigin(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed || hasCrLfOrControl(trimmed)) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    return parsed.origin;
  } catch {
    return null;
  }
}

/**
 * Validates contact backend configuration from environment variables.
 * When called without arguments, the validated result is cached per process.
 */
export function getContactConfig(
  envSource?: Record<string, string | undefined>,
): ContactConfigResult {
  const useCache = envSource === undefined;
  if (useCache && cachedResult) {
    return cachedResult;
  }

  const env = envSource ?? process.env;
  const isProd = env.NODE_ENV === "production";

  const rawDryRun = env.CONTACT_DRY_RUN?.trim() ?? "";
  let dryRun = false;
  if (rawDryRun === "true") {
    if (isProd) {
      if (!useCache || !warnedDryRunInProd) {
        if (useCache) warnedDryRunInProd = true;
        console.warn("[contact] dry_run_ignored_in_production");
      }
    } else {
      dryRun = true;
    }
  } else if (rawDryRun.length > 0 && isProd) {
    if (!useCache || !warnedDryRunInProd) {
      if (useCache) warnedDryRunInProd = true;
      console.warn("[contact] dry_run_ignored_in_production");
    }
  }

  const missing: string[] = [];

  const rawResend = env.RESEND_API_KEY?.trim() ?? "";
  if (dryRun) {
    if (rawResend.length > 0 && (!rawResend.startsWith("re_") || hasCrLfOrControl(rawResend))) {
      missing.push("RESEND_API_KEY");
    }
  } else if (!rawResend || !rawResend.startsWith("re_") || hasCrLfOrControl(rawResend)) {
    missing.push("RESEND_API_KEY");
  }

  const rawToEmail = env.CONTACT_TO_EMAIL?.trim() ?? "";
  if (!isValidEmailAddress(rawToEmail)) {
    missing.push("CONTACT_TO_EMAIL");
  }

  const rawFromEmail = env.CONTACT_FROM_EMAIL?.trim() ?? "";
  if (!isValidFromField(rawFromEmail)) {
    missing.push("CONTACT_FROM_EMAIL");
  }

  const rawSiteUrl = env.NEXT_PUBLIC_SITE_URL?.trim() ?? "";
  const siteUrl = parseSiteOrigin(rawSiteUrl);
  if (!siteUrl) {
    missing.push("NEXT_PUBLIC_SITE_URL");
  }

  const rawTurnstile = env.TURNSTILE_SECRET_KEY?.trim() ?? "";
  let turnstileSecret: string | null = null;
  if (rawTurnstile.length > 0) {
    if (hasCrLfOrControl(rawTurnstile)) {
      missing.push("TURNSTILE_SECRET_KEY");
    } else {
      turnstileSecret = rawTurnstile;
    }
  } else if (isProd) {
    missing.push("TURNSTILE_SECRET_KEY");
  }

  const rawSalt = env.RATE_LIMIT_SALT?.trim() ?? "";
  const salt = rawSalt.length > 0 && !hasCrLfOrControl(rawSalt) ? rawSalt : processSalt;

  const trustProxy = env.TRUST_PROXY_HEADERS?.trim() === "true";

  const result: ContactConfigResult =
    missing.length > 0
      ? { ok: false, missing }
      : {
          ok: true,
          config: {
            resendApiKey: rawResend,
            toEmail: rawToEmail,
            fromEmail: rawFromEmail,
            siteUrl: siteUrl!,
            turnstileSecret,
            dryRun,
            trustProxy,
            salt,
          },
        };

  if (useCache) {
    cachedResult = result;
    if (!result.ok && !warnedNotOk) {
      warnedNotOk = true;
      console.warn(`[contact] config_not_ok missing=${result.missing.join(",")}`);
    }
  }

  return result;
}
