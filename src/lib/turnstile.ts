import { z } from "zod";

export type TurnstileResult = "ok" | "failed" | "unavailable";

const DEFAULT_VERIFY_ENDPOINT = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
const VERIFY_TIMEOUT_MS = 5000;

const siteVerifySchema = z.object({
  success: z.boolean(),
});

/**
 * Verifies a Cloudflare Turnstile token server-side with a strict 5s timeout.
 * Fails closed: network errors, timeouts, and invalid responses return "unavailable".
 */
export async function verifyTurnstile(
  token: string | undefined,
  secret: string,
  ip: string | null,
  endpointOverride?: string,
): Promise<TurnstileResult> {
  const cleanedToken = token?.trim() ?? "";
  if (!cleanedToken) {
    return "failed";
  }

  const body = new URLSearchParams();
  body.set("secret", secret);
  body.set("response", cleanedToken);
  if (ip && ip !== "unknown") {
    body.set("remoteip", ip);
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), VERIFY_TIMEOUT_MS);

  try {
    const response = await fetch(endpointOverride ?? DEFAULT_VERIFY_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: body.toString(),
      cache: "no-store",
      signal: controller.signal,
    });

    if (!response.ok) {
      return "unavailable";
    }

    let rawJson: unknown;
    try {
      rawJson = await response.json();
    } catch {
      return "unavailable";
    }

    const parsed = siteVerifySchema.safeParse(rawJson);
    if (!parsed.success) {
      return "unavailable";
    }

    return parsed.data.success ? "ok" : "failed";
  } catch {
    return "unavailable";
  } finally {
    clearTimeout(timeoutId);
  }
}
