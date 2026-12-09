import { z } from "zod";
import { normalizeMultiLine, normalizeSingleLine } from "@/lib/sanitize";
import type { ContactFieldName } from "@/types";

// Disable JIT Function() probe so strict CSP never logs eval violation in browsers.
z.config({ jitless: true });

export const CONTACT_LIMITS = {
  nameMin: 2,
  nameMax: 80,
  emailMax: 254,
  messageMin: 10,
  messageMax: 2000,
} as const;

export type { ContactFieldName };

const nameSchema = z.preprocess(
  (value) => (typeof value === "string" ? normalizeSingleLine(value) : value),
  z
    .string({ error: "Please enter your name" })
    .min(1, "Please enter your name")
    .min(CONTACT_LIMITS.nameMin, "Name should be at least 2 characters")
    .max(CONTACT_LIMITS.nameMax, "Name must be 80 characters or fewer")
    .refine(
      (value) => !value.includes("<") && !value.includes(">"),
      "Name cannot contain < or > characters",
    )
    .refine((value) => /\p{L}/u.test(value), "Name must contain at least one letter"),
);

const emailSchema = z.preprocess(
  (value) => (typeof value === "string" ? normalizeSingleLine(value).toLowerCase() : value),
  z
    .string({ error: "Please enter your email address" })
    .min(1, "Please enter your email address")
    .max(CONTACT_LIMITS.emailMax, "Email address is too long")
    .pipe(z.email({ error: "That email address doesn't look right" })),
);

const messageSchema = z.preprocess(
  (value) => (typeof value === "string" ? normalizeMultiLine(value) : value),
  z
    .string({ error: "Please enter your message" })
    .min(1, "Please enter your message")
    .min(CONTACT_LIMITS.messageMin, "Your message should be at least 10 characters")
    .max(CONTACT_LIMITS.messageMax, "Your message must be 2000 characters or fewer"),
);

export const contactSchema = z
  .object({
    name: nameSchema,
    email: emailSchema,
    message: messageSchema,
    website: z.string().max(0, "Invalid submission").optional(),
    elapsedMs: z.number().finite().min(0).max(86_400_000).optional(),
    captchaToken: z.string().max(2048).optional(),
  })
  .strict();

export type ContactInput = z.infer<typeof contactSchema>;

export type ContactValidationResult =
  | { ok: true; data: ContactInput }
  | { ok: false; errors: Partial<Record<ContactFieldName, string>> };

/**
 * Validates and normalizes contact form input, returning only the first error per field.
 */
export function validateContact(input: unknown): ContactValidationResult {
  const parsed = contactSchema.safeParse(input);
  if (parsed.success) {
    return { ok: true, data: parsed.data };
  }

  const errors: Partial<Record<ContactFieldName, string>> = {};
  for (const issue of parsed.error.issues) {
    const field = issue.path[0];
    if ((field === "name" || field === "email" || field === "message") && !errors[field]) {
      errors[field] = issue.message;
    }
  }

  return { ok: false, errors };
}
