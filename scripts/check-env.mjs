const isProd = process.env.NODE_ENV === "production";

function isPresent(name) {
  const raw = process.env[name];
  return typeof raw === "string" && raw.trim().length > 0;
}

function getTrimmed(name) {
  const raw = process.env[name];
  return typeof raw === "string" ? raw.trim() : "";
}

function hasControlChars(value) {
  return /[\r\n\u0000-\u001f\u007f]/.test(value);
}

function isSimpleEmail(value) {
  if (!value || hasControlChars(value) || value.length > 254) return false;
  return /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(value);
}

function isValidFrom(value) {
  if (!value || hasControlChars(value)) return false;
  const angle = /^([^<>]+)<([^<>]+)>$/.exec(value);
  if (angle) {
    return angle[1].trim().length > 0 && isSimpleEmail(angle[2].trim());
  }
  return isSimpleEmail(value);
}

const VARIABLES = [
  { name: "RESEND_API_KEY", requiredInProd: true },
  { name: "CONTACT_TO_EMAIL", requiredInProd: true },
  { name: "CONTACT_FROM_EMAIL", requiredInProd: true },
  { name: "NEXT_PUBLIC_SITE_URL", requiredInProd: true },
  { name: "NEXT_PUBLIC_TURNSTILE_SITE_KEY", requiredInProd: true },
  { name: "TURNSTILE_SECRET_KEY", requiredInProd: true },
  { name: "RATE_LIMIT_SALT", requiredInProd: false },
  { name: "TRUST_PROXY_HEADERS", requiredInProd: false },
  { name: "CONTACT_DRY_RUN", requiredInProd: false },
  { name: "CSP_REPORT_ONLY", requiredInProd: false },
  { name: "GITHUB_TOKEN", requiredInProd: false },
  { name: "CODING_STATS_MODE", requiredInProd: false },
];

const warnings = [];
const missingRequired = [];

console.log(`Environment check (NODE_ENV=${process.env.NODE_ENV ?? "unset"})`);

for (const item of VARIABLES) {
  const present = isPresent(item.name);
  const status = present ? "set" : "missing";
  const reqTag = item.requiredInProd ? "required" : "optional";
  console.log(`- ${item.name}: ${status} (${reqTag})`);
  if (item.requiredInProd && !present) {
    missingRequired.push(item.name);
  }
}

const siteUrlRaw = getTrimmed("NEXT_PUBLIC_SITE_URL");
if (siteUrlRaw) {
  try {
    const parsed = new URL(siteUrlRaw);
    if (parsed.protocol !== "https:") {
      warnings.push("NEXT_PUBLIC_SITE_URL does not use https:");
    }
    if (
      parsed.hostname === "localhost" ||
      parsed.hostname === "127.0.0.1" ||
      parsed.hostname === "::1" ||
      parsed.hostname.includes("localhost")
    ) {
      warnings.push("NEXT_PUBLIC_SITE_URL points to localhost");
    }
  } catch {
    warnings.push("NEXT_PUBLIC_SITE_URL is not a valid URL");
  }
}

const resendKey = getTrimmed("RESEND_API_KEY");
if (resendKey && (!resendKey.startsWith("re_") || hasControlChars(resendKey))) {
  warnings.push('RESEND_API_KEY does not start with "re_"');
}

const toEmail = getTrimmed("CONTACT_TO_EMAIL");
if (toEmail && !isSimpleEmail(toEmail)) {
  warnings.push("CONTACT_TO_EMAIL is not a valid email address");
}

const fromEmail = getTrimmed("CONTACT_FROM_EMAIL");
if (fromEmail && !isValidFrom(fromEmail)) {
  warnings.push("CONTACT_FROM_EMAIL is not a valid sender format");
}

if (!isPresent("TURNSTILE_SECRET_KEY")) {
  warnings.push("TURNSTILE_SECRET_KEY is missing (contact API rejects requests in production)");
}

if (!isPresent("RATE_LIMIT_SALT")) {
  warnings.push("RATE_LIMIT_SALT is missing (per-process random salt will be used)");
}

if (isPresent("CONTACT_DRY_RUN")) {
  warnings.push("CONTACT_DRY_RUN is set (remove from production; ignored in production)");
}

if (isPresent("CSP_REPORT_ONLY")) {
  warnings.push("CSP_REPORT_ONLY is set (CSP will report only instead of enforcing)");
}

if (isPresent("TRUST_PROXY_HEADERS")) {
  warnings.push("TRUST_PROXY_HEADERS is set (not needed on Vercel)");
}

if (warnings.length > 0) {
  console.log("\nWarnings:");
  for (const w of warnings) {
    console.warn(`! ${w}`);
  }
}

if (isProd && missingRequired.length > 0) {
  console.error(`\nMissing required production variables: ${missingRequired.join(", ")}`);
  process.exit(1);
}

console.log("\nEnvironment check complete.");
