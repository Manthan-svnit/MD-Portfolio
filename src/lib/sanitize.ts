const CONTROL_AND_BIDI_RE =
  /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g;

/**
 * Strips C0/C1 control characters and invisible zero-width/bidi override characters
 * while preserving `\n` and `\t`.
 */
export function stripControlChars(value: string): string {
  return value.replace(CONTROL_AND_BIDI_RE, "");
}

/**
 * Normalizes a single-line string using Unicode NFC, strips control characters,
 * collapses all whitespace runs (including newlines) into single spaces, and trims.
 */
export function normalizeSingleLine(value: string): string {
  return stripControlChars(value.normalize("NFC")).replace(/\s+/g, " ").trim();
}

/**
 * Normalizes a multi-line string using Unicode NFC, normalizes CRLF/CR to LF,
 * strips control characters, trims trailing spaces per line, collapses 3+ newlines
 * into 2, and trims leading/trailing whitespace.
 */
export function normalizeMultiLine(value: string): string {
  const unified = stripControlChars(value.normalize("NFC").replace(/\r\n?/g, "\n"));
  return unified
    .replace(/[ \t]+$/gm, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
