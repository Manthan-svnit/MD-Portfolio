import { createHash } from "node:crypto";
import { Resend } from "resend";
import type { ContactConfig } from "@/lib/env";

const SEND_TIMEOUT_MS = 10_000;
const IDEMPOTENCY_BUCKET_MS = 10 * 60_000;

let cachedResend: Resend | null = null;
let cachedApiKey: string | null = null;

export interface ContactEmailInput {
  name: string;
  email: string;
  message: string;
  sentAt: Date;
}

export interface BuiltContactEmail {
  subject: string;
  text: string;
  html: string;
}

/**
 * Escapes HTML metacharacters so user-supplied values are safe inside HTML bodies.
 */
export function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;")
    .replaceAll("`", "&#96;");
}

function stripHeaderControls(value: string): string {
  return value.replace(/[\u0000-\u001f\u007f-\u009f]/g, "").trim();
}

/**
 * Builds subject, plain-text, and self-contained inline-styled HTML bodies
 * with zero external resources and escaped user fields.
 */
export function buildContactEmail({
  name,
  email,
  message,
  sentAt,
}: ContactEmailInput): BuiltContactEmail {
  const safeNameForSubject = stripHeaderControls(name).slice(0, 60) || "Visitor";
  const subject = `Portfolio message from ${safeNameForSubject}`;
  const isoTimestamp = sentAt.toISOString();

  const text = [
    "New portfolio contact submission",
    `Name: ${name}`,
    `Email: ${email}`,
    `Sent: ${isoTimestamp}`,
    "",
    "Message:",
    message,
  ].join("\n");

  const safeNameHtml = escapeHtml(name);
  const safeEmailHtml = escapeHtml(email);
  const safeSentHtml = escapeHtml(isoTimestamp);
  const safeMessageHtml = escapeHtml(message);

  const html = [
    '<div style="background-color:#02040a;color:#e6f1ff;padding:24px;font-family:-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif;">',
    '  <div style="max-width:600px;margin:0 auto;background-color:#071226;border:1px solid #163a5f;border-radius:12px;padding:24px;">',
    '    <h1 style="margin:0 0 16px;font-size:18px;line-height:1.4;color:#00e5ff;">New Portfolio Contact Submission</h1>',
    '    <table style="width:100%;border-collapse:collapse;margin-bottom:20px;font-size:14px;line-height:1.5;">',
    "      <tr>",
    '        <td style="padding:6px 12px 6px 0;color:#8ba4c7;width:72px;vertical-align:top;">Name</td>',
    `        <td style="padding:6px 0;color:#e6f1ff;font-weight:600;">${safeNameHtml}</td>`,
    "      </tr>",
    "      <tr>",
    '        <td style="padding:6px 12px 6px 0;color:#8ba4c7;vertical-align:top;">Email</td>',
    `        <td style="padding:6px 0;color:#e6f1ff;">${safeEmailHtml}</td>`,
    "      </tr>",
    "      <tr>",
    '        <td style="padding:6px 12px 6px 0;color:#8ba4c7;vertical-align:top;">Sent</td>',
    `        <td style="padding:6px 0;color:#8ba4c7;font-family:monospace;">${safeSentHtml}</td>`,
    "      </tr>",
    "    </table>",
    '    <div style="border-top:1px solid #163a5f;padding-top:16px;">',
    '      <div style="margin-bottom:8px;font-size:12px;text-transform:uppercase;letter-spacing:0.08em;color:#8ba4c7;">Message</div>',
    `      <div style="white-space:pre-wrap;word-break:break-word;font-size:14px;line-height:1.65;color:#e6f1ff;background-color:#040b18;border:1px solid #122b49;border-radius:8px;padding:14px;">${safeMessageHtml}</div>`,
    "    </div>",
    "  </div>",
    "</div>",
  ].join("\n");

  return { subject, text, html };
}

function getResendClient(apiKey: string): Resend {
  if (!cachedResend || cachedApiKey !== apiKey) {
    cachedResend = new Resend(apiKey);
    cachedApiKey = apiKey;
  }
  return cachedResend;
}

/**
 * Sends the portfolio notification email via Resend with a 10s timeout and
 * 10-minute idempotency key. In dry-run mode, skips network calls safely.
 */
export async function sendContactEmail(
  config: ContactConfig,
  content: BuiltContactEmail,
  replyTo: string,
): Promise<{ ok: true } | { ok: false; reason: string }> {
  if (config.dryRun) {
    console.info("[contact] dry-run, email not sent");
    return { ok: true };
  }

  const safeReplyTo = stripHeaderControls(replyTo);
  const bucket = Math.floor(Date.now() / IDEMPOTENCY_BUCKET_MS);
  const digest = createHash("sha256")
    .update(`${safeReplyTo}\0${content.subject}\0${content.text}`)
    .digest("hex")
    .slice(0, 32);
  const idempotencyKey = `contact-${bucket}-${digest}`;

  const resend = getResendClient(config.resendApiKey);

  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timeoutId = setTimeout(() => {
      const err = new Error("Resend request timed out");
      err.name = "TimeoutError";
      reject(err);
    }, SEND_TIMEOUT_MS);
  });

  try {
    const response = await Promise.race([
      resend.emails.send(
        {
          from: config.fromEmail,
          to: config.toEmail,
          replyTo: safeReplyTo,
          subject: content.subject,
          text: content.text,
          html: content.html,
        },
        { idempotencyKey },
      ),
      timeoutPromise,
    ]);

    if (response.error) {
      const statusPart =
        typeof response.error.statusCode === "number"
          ? ` statusCode=${response.error.statusCode}`
          : "";
      console.error(`[contact] resend_error name=${response.error.name}${statusPart}`);
      return { ok: false, reason: "send_failed" };
    }

    return { ok: true };
  } catch (error) {
    const errName = error instanceof Error ? error.name : "UnknownError";
    const maybeStatus =
      typeof error === "object" &&
      error !== null &&
      "statusCode" in error &&
      typeof (error as { statusCode?: unknown }).statusCode === "number"
        ? ` statusCode=${(error as { statusCode: number }).statusCode}`
        : "";
    console.error(`[contact] resend_error name=${errName}${maybeStatus}`);
    return { ok: false, reason: "send_failed" };
  } finally {
    if (timeoutId !== undefined) {
      clearTimeout(timeoutId);
    }
  }
}
