import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const EXCLUDED_DIRS = new Set(["node_modules", ".next", ".git"]);
const EXCLUDED_FILES = new Set([".env.local", "package-lock.json"]);
const BINARY_EXTENSIONS = new Set([".png", ".jpg", ".jpeg", ".webp", ".ico", ".pdf", ".woff2"]);
const FORBIDDEN_FILENAMES = new Set([".env", ".env.production", "id_rsa"]);

const CLOUDFLARE_DUMMY_ALLOWLIST = new Set([
  "1x00000000000000000000AA",
  "1x0000000000000000000000000000000AA",
  "2x00000000000000000000AB",
  "2x0000000000000000000000000000000AA",
  "3x00000000000000000000FF",
]);

function isPlaceholderValue(value) {
  const v = value.trim();
  if (!v) return true;
  if (CLOUDFLARE_DUMMY_ALLOWLIST.has(v)) return true;
  const lower = v.toLowerCase();
  return (
    lower.startsWith("your_") ||
    lower.startsWith("xxx") ||
    lower.startsWith("placeholder") ||
    lower.startsWith("dummy") ||
    lower.startsWith("example")
  );
}

const TOKEN_PATTERNS = [
  { name: "RESEND_API_KEY", regex: /re_[A-Za-z0-9_]{20,}/g },
  { name: "TURNSTILE_SECRET_KEY", regex: /0x4[A-Za-z0-9_-]{20,}/g },
  { name: "SK_API_KEY", regex: /sk-[A-Za-z0-9_-]{20,}/g },
  { name: "GITHUB_TOKEN", regex: /gh[pousr]_[A-Za-z0-9]{30,}/g },
  { name: "AWS_ACCESS_KEY", regex: /AKIA[0-9A-Z]{16}/g },
  { name: "GOOGLE_API_KEY", regex: /AIza[0-9A-Za-z_-]{35}/g },
  { name: "SLACK_TOKEN", regex: /xox[baprs]-[A-Za-z0-9-]{10,}/g },
  { name: "PRIVATE_KEY_HEADER", regex: /-----BEGIN [A-Z ]*PRIVATE KEY-----/g },
];

const ASSIGNMENT_PATTERN = /(?:API_KEY|SECRET|TOKEN|PASSWORD)\s*[:=]\s*["']([^"']{16,})["']/gi;

const findings = [];

function checkGitIgnore() {
  const gitignorePath = path.join(ROOT, ".gitignore");
  if (!fs.existsSync(gitignorePath)) {
    findings.push({ file: ".gitignore", line: 0, pattern: "MISSING_GITIGNORE" });
    return;
  }

  const lines = fs
    .readFileSync(gitignorePath, "utf8")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith("#"));

  const ignoresEnvWildcard = lines.includes(".env*") || lines.includes(".env.local");
  const allowsEnvExample = lines.includes("!.env.example");
  if (!ignoresEnvWildcard || !allowsEnvExample) {
    findings.push({
      file: ".gitignore",
      line: 1,
      pattern: "ENV_IGNORE_RULE_MISSING",
    });
  }

  if (fs.existsSync(path.join(ROOT, ".git"))) {
    const res = spawnSync("git", ["check-ignore", "-q", ".env.local"], { cwd: ROOT });
    if (res.status !== 0) {
      findings.push({
        file: ".env.local",
        line: 0,
        pattern: "ENV_LOCAL_NOT_GITIGNORED",
      });
    }
  }
}

function scanDirectory(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    const relPath = path.relative(ROOT, fullPath);

    if (entry.isDirectory()) {
      if (EXCLUDED_DIRS.has(entry.name)) continue;
      scanDirectory(fullPath);
      continue;
    }

    if (EXCLUDED_FILES.has(entry.name)) continue;

    if (
      FORBIDDEN_FILENAMES.has(entry.name) ||
      entry.name.endsWith(".pem") ||
      entry.name.endsWith(".key")
    ) {
      findings.push({ file: relPath, line: 0, pattern: "FORBIDDEN_SECRET_FILE" });
    }

    const ext = path.extname(entry.name).toLowerCase();
    if (BINARY_EXTENSIONS.has(ext)) continue;

    let content;
    try {
      content = fs.readFileSync(fullPath, "utf8");
    } catch {
      continue;
    }

    const lines = content.split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
      const lineText = lines[i];

      for (const { name, regex } of TOKEN_PATTERNS) {
        regex.lastIndex = 0;
        let match;
        while ((match = regex.exec(lineText)) !== null) {
          if (!isPlaceholderValue(match[0])) {
            findings.push({ file: relPath, line: i + 1, pattern: name });
            break;
          }
        }
      }

      ASSIGNMENT_PATTERN.lastIndex = 0;
      let assignMatch;
      while ((assignMatch = ASSIGNMENT_PATTERN.exec(lineText)) !== null) {
        const assignedValue = assignMatch[1] ?? "";
        if (!isPlaceholderValue(assignedValue)) {
          findings.push({ file: relPath, line: i + 1, pattern: "SECRET_ASSIGNMENT" });
          break;
        }
      }
    }
  }
}

checkGitIgnore();
scanDirectory(ROOT);

if (findings.length > 0) {
  for (const f of findings) {
    console.error(`${f.file}:${f.line} [${f.pattern}]`);
  }
  process.exit(1);
}

console.log("Secret scan clean: 0 findings.");
