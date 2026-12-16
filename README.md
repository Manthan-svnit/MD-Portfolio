# Manthan Dhangar — Portfolio

Personal portfolio for Manthan Dhangar (AI & Full-Stack Developer at NIT Surat), built with a dark neon-blue HUD visual language, interactive constellation canvas, animated project showcase, and hardened contact pipeline.

## Tech Stack

- **Framework:** Next.js 16 (App Router, Turbopack), React 19, TypeScript (`strict`)
- **Styling & Motion:** Tailwind CSS v4, Framer Motion
- **Validation & Email:** Zod, Resend SDK, Cloudflare Turnstile
- **Fonts & Icons:** `next/font/google` (Orbitron, Inter), `lucide-react`

## Folder Structure

```
src/
  app/                # App Router pages, metadata routes (sitemap, robots, OG, icons), error boundaries, /api/contact
  components/
    background/       # Interactive StarField constellation canvas
    intro/            # IntroLoader session entrance animation
    layout/           # Navbar, Footer, MotionProvider, CustomCursor
    sections/         # Hero, About, Experience, Projects, Skills, Contact
    seo/              # Nonce-aware JsonLd component
    ui/               # Reusable HUD cards, NeonButton, ContactForm, TurnstileWidget, ProjectCard
  data/               # Portfolio content (site, experience, projects, skills)
  hooks/              # Mouse position and reduced-motion hooks
  lib/                # Site URL helper, validation, sanitization, env config, rate limiter, Turnstile, Resend mailer
  types/              # Shared TypeScript interfaces and API contracts
  proxy.ts            # Next.js 16 proxy enforcing per-request CSP nonces and probe/method guards
public/
  images/             # Local image assets
  .well-known/        # security.txt
  resume.pdf          # Resume document
scripts/
  check-secrets.mjs   # Repository secret and gitignore scanner
```

## Getting Started

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create `.env.local` from `.env.example` and configure your values (keep `CONTACT_DRY_RUN=true` during local testing to skip real email delivery).

3. Run the development server:

   ```bash
   npm run dev
   ```

4. Build and start for production verification:

   ```bash
   npm run build
   npm start
   ```

## Environment Variables

Configure these in `.env.local` (development) or your hosting environment:

- `RESEND_API_KEY` — Server-only Resend API key (`re_...`) used to send contact emails (optional in dev dry-run mode).
- `CONTACT_TO_EMAIL` — Destination inbox address receiving contact form submissions.
- `CONTACT_FROM_EMAIL` — Verified sender identity (`addr@host` or `Name <addr@host>`).
- `NEXT_PUBLIC_SITE_URL` — Public site origin (`https://...`) used for canonical links, sitemap, Open Graph URLs, and API `Origin` checks.
- `NEXT_PUBLIC_TURNSTILE_SITE_KEY` — Public Cloudflare Turnstile site key rendered lazily on the contact form.
- `TURNSTILE_SECRET_KEY` — Server-only Cloudflare Turnstile secret key (required in production; fails closed if missing or unreachable).
- `RATE_LIMIT_SALT` — Optional long random string used to salt hashed IPs and emails in rate-limit buckets.
- `TRUST_PROXY_HEADERS` — Optional (`"true"`) to trust forwarded IP headers when running behind a trusted proxy (auto-enabled on Vercel).
- `CONTACT_DRY_RUN` — Development-only (`"true"`) to log dry-run deliveries without calling Resend (ignored in production).
- `CSP_REPORT_ONLY` — Optional (`"true"`) to emit `Content-Security-Policy-Report-Only` instead of enforcing `Content-Security-Policy`.
- `GITHUB_TOKEN` — Optional server-only GitHub token (create a fine-grained token with Public repositories read-only and NO permissions) to fetch contribution graphs via GitHub GraphQL and raise API rate limits.
- `CODING_STATS_MODE` — Development-only (`"live"` default | `"fixture"` | `"fail"`) to simulate live coding stats states in Experience (ignored in production).

## Security Design

- **Content Security Policy & Nonces:** `src/proxy.ts` generates a fresh random per-request nonce (`x-nonce` + `Content-Security-Policy`), opts layouts into dynamic SSR so framework and Framer Motion styles/scripts receive nonces without `'unsafe-inline'` in `script-src`, and blocks common probe paths (`/.env`, `/.git`, `/wp-admin`, `/xmlrpc.php`, `/phpmyadmin`) and non-`GET`/`HEAD` requests to pages.
- **Security Headers:** `next.config.ts` sets `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, `Cross-Origin-Opener-Policy: same-origin`, `Cross-Origin-Resource-Policy: same-origin`, `X-DNS-Prefetch-Control: off`, `X-Permitted-Cross-Domain-Policies: none`, `poweredByHeader: false`, and production-only HSTS.
- **Contact Endpoint (`POST /api/contact`):** Enforces exact same-origin (`Origin` + `Sec-Fetch-Site`), `application/json` content type, a 16 KB byte limit, honeypot & timing checks, Zod input sanitization, four sliding-window rate limits using SHA-256 keyed hashes, Turnstile server verification, HTML escaping, and safe email header construction.

## Scripts

- `npm run dev` — Start the Next.js development server.
- `npm run build` — Create the production Next.js build.
- `npm start` — Run the production server.
- `npm run lint` — Run ESLint across the repository.
- `npm run format` — Format files with Prettier.
- `npm run typecheck` — Run `tsc --noEmit` with strict TypeScript checking.
- `npm run check:secrets` — Scan tracked/untracked workspace files and `.gitignore` for accidental secrets or unignored `.env*` files.
- `npm run check:env` — Verify required environment variable names from `process.env` and warn on misconfigurations without printing values.

## Deploy

See the click-by-click deployment checklist in [docs/DEPLOY.md](docs/DEPLOY.md) covering GitHub setup, Vercel environment variables, Cloudflare Turnstile, Resend, custom domains, and rollbacks.

- **Enable pre-commit checks on a fresh clone** _(zero extra packages required)_:

  ```bash
  git config core.hooksPath .githooks
  ```

- **Rehearse production environment variables locally:**

  ```bash
  npm run check:env
  ```
