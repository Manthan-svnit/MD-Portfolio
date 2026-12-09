import { z } from "zod";
import type { ContactFieldName, ContactInput } from "@/lib/validation";

z.config({ jitless: true });

export type SubmitResult =
  | { kind: "success" }
  | { kind: "validation"; errors: Partial<Record<ContactFieldName, string>> }
  | { kind: "rate_limited"; retryAfterSeconds: number }
  | { kind: "captcha"; message: string }
  | { kind: "disabled" }
  | { kind: "server" }
  | { kind: "network" };

const fieldErrorsSchema = z
  .object({
    name: z.string().optional(),
    email: z.string().optional(),
    message: z.string().optional(),
  })
  .partial();

const apiResponseSchema = z.discriminatedUnion("ok", [
  z.object({ ok: z.literal(true) }),
  z.object({
    ok: z.literal(false),
    code: z.enum(["validation", "rate_limited", "captcha", "server", "disabled"]),
    message: z.string().optional(),
    errors: fieldErrorsSchema.optional(),
    retryAfterSeconds: z.number().optional(),
  }),
]);

function parseRetryAfter(headerValue: string | null, fallbackBody?: number): number {
  const raw = headerValue !== null ? Number(headerValue.trim()) : fallbackBody;
  if (typeof raw !== "number" || !Number.isFinite(raw)) {
    return 60;
  }
  return Math.max(1, Math.min(3600, Math.round(raw)));
}

/**
 * Submits normalized contact data to `/api/contact` with defensive response validation.
 */
export async function submitContact(
  payload: ContactInput,
  signal: AbortSignal,
): Promise<SubmitResult> {
  let response: Response;
  try {
    response = await fetch("/api/contact", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(payload),
      credentials: "same-origin",
      cache: "no-store",
      redirect: "error",
      signal,
    });
  } catch {
    return { kind: "network" };
  }

  let rawBody: unknown = null;
  try {
    rawBody = await response.json();
  } catch {
    if (response.status === 501) return { kind: "disabled" };
    if (response.status === 429) {
      return {
        kind: "rate_limited",
        retryAfterSeconds: parseRetryAfter(response.headers.get("Retry-After")),
      };
    }
    return { kind: "server" };
  }

  const parsed = apiResponseSchema.safeParse(rawBody);
  if (!parsed.success) {
    if (response.status === 501) return { kind: "disabled" };
    if (response.status === 429) {
      return {
        kind: "rate_limited",
        retryAfterSeconds: parseRetryAfter(response.headers.get("Retry-After")),
      };
    }
    return { kind: "server" };
  }

  const data = parsed.data;

  if (response.status === 200 && data.ok) {
    return { kind: "success" };
  }

  if (data.ok) {
    return { kind: "server" };
  }

  if (response.status === 501 || data.code === "disabled") {
    return { kind: "disabled" };
  }

  if (response.status === 429 || data.code === "rate_limited") {
    return {
      kind: "rate_limited",
      retryAfterSeconds: parseRetryAfter(
        response.headers.get("Retry-After"),
        data.retryAfterSeconds,
      ),
    };
  }

  if (response.status === 400 && data.code === "captcha") {
    return {
      kind: "captcha",
      message: data.message || "We couldn't verify you're human. Please try again.",
    };
  }

  if (response.status === 400 && data.code === "validation") {
    return {
      kind: "validation",
      errors: data.errors ?? {},
    };
  }

  return { kind: "server" };
}
