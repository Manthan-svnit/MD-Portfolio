# Deployment Guide — Manthan Dhangar Portfolio

This guide walks step by step through publishing the portfolio with **GitHub**, **Vercel**, **Cloudflare Turnstile**, and **Resend** without exposing secrets.

---

## a. Push Code to GitHub

1. **Private or Public repository:** Either works safely because `.env.local` is ignored by `.gitignore`, `npm run check:secrets` blocks secret patterns, and the local `.githooks/pre-commit` hook runs `check:secrets` and `typecheck` before every commit.
2. **Enable the pre-commit hook on any fresh clone:**
   ```bash
   git config core.hooksPath .githooks
   ```
   _(Optional `prepare` note: `.githooks` has zero extra dependencies; run the command above once per clone to activate pre-commit checks.)_
3. **Create the repository on GitHub** (`MD-Portfolio` or similar, without an auto-generated README/license), then connect and push from the project directory (`md-portfolio/`):
   ```bash
   git remote add origin https://github.com/<your-username>/MD-Portfolio.git
   git branch -M main
   git push -u origin main
   ```
   Use the browser sign-in prompt or Git Credential Manager when pushing — never paste Personal Access Tokens into terminal commands or code.

---

## b. Create & Configure the Vercel Project

1. Sign in at **vercel.com** with GitHub and click **Add New… → Project**.
2. Import your repository (`MD-Portfolio`).
3. Leave the framework defaults unchanged:
   - **Framework Preset:** `Next.js`
   - **Root Directory:** `./` (or `md-portfolio` if the Git repo wraps a parent directory)
   - **Build Command:** `npm run build`
   - **Output Directory:** `.next`
   - **Node.js Version:** `20.x` or `22.x`
4. **Function Region:** After importing (or under **Project Settings → Functions**), pick a region close to your visitors — for example **Mumbai (`bom1`)** if most visitors are in India.
   - _Why:_ Because `src/proxy.ts` generates a fresh per-request Content-Security-Policy nonce, HTML pages render dynamically in Serverless Functions, while static CSS, JS, fonts, and images are cached and served globally from Vercel's CDN.

---

## c. Add Environment Variables in Vercel (Production Scope)

Under **Project Settings → Environment Variables**, add these variables scoped to **Production** (never copy `.env.local` verbatim if it uses localhost or dummy keys):

| Variable                         | Visibility          | Required in Prod | Format / Value                      | Notes                                               |
| :------------------------------- | :------------------ | :--------------- | :---------------------------------- | :-------------------------------------------------- |
| `RESEND_API_KEY`                 | Secret              | Yes              | `re_...`                            | From Resend Dashboard → API Keys                    |
| `CONTACT_TO_EMAIL`               | Secret              | Yes              | `you@domain.com`                    | Inbox receiving contact messages                    |
| `CONTACT_FROM_EMAIL`             | Secret              | Yes              | `Portfolio <onboarding@resend.dev>` | `"Name <addr@host>"` or plain email; no line breaks |
| `NEXT_PUBLIC_SITE_URL`           | Public (build-time) | Yes              | `https://your-site.vercel.app`      | Exact origin, **no trailing slash**                 |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Public (build-time) | Yes              | `0x4...`                            | Cloudflare Turnstile **Site Key**                   |
| `TURNSTILE_SECRET_KEY`           | Secret              | Yes              | `0x4...`                            | Cloudflare Turnstile **Secret Key**                 |
| `RATE_LIMIT_SALT`                | Secret              | Recommended      | 64-char hex string                  | Generate locally (see below)                        |

Generate a strong `RATE_LIMIT_SALT` locally:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### Important rules about environment variables

- **`NEXT_PUBLIC_*` variables are baked in at build time:** Changing `NEXT_PUBLIC_SITE_URL` or `NEXT_PUBLIC_TURNSTILE_SITE_KEY` does not take effect until you trigger a **Redeploy** in Vercel.
- **Do NOT set these in Production:**
  - `CONTACT_DRY_RUN` — development only (ignored in production and logs a warning).
  - `CSP_REPORT_ONLY` — keep unset unless temporarily debugging CSP (`"true"` weakens enforcement to report-only).
  - `TRUST_PROXY_HEADERS` — unnecessary on Vercel (`VERCEL` proxy headers are automatically used).
- **Preview deployments:** Vercel Preview URLs will receive `403` on `/api/contact` because `POST /api/contact` enforces an exact same-origin check against `NEXT_PUBLIC_SITE_URL`. This is intentional.
- **Rehearse locally** (no values are ever printed):
  ```bash
  npm run check:env
  ```

---

## d. Cloudflare Turnstile Setup

1. Open **Cloudflare Dashboard → Turnstile → Add widget**.
2. Set **Widget Mode** to **Managed** (recommended interactive fallback without unnecessary friction).
3. Under **Hostname Management**, add:
   - `localhost` (for local development/testing)
   - Your Vercel production hostname (`<your-project>.vercel.app`)
   - Your custom domain once connected (e.g. `yourdomain.com`)
4. Copy the **Site Key** into `NEXT_PUBLIC_TURNSTILE_SITE_KEY` and the **Secret Key** into `TURNSTILE_SECRET_KEY`. Remember Cloudflare's public dummy keys (`1x...` / `2x...`) only exist for tests and accept any hostname — never use dummy keys in production.

---

## e. Resend Email Setup

1. Create an API key in **Resend Dashboard → API Keys** (`re_...`) with **Sending access**.
2. With Resend's free `onboarding@resend.dev` sender (`CONTACT_FROM_EMAIL="Manthan Portfolio <onboarding@resend.dev>"`), emails are delivered only to the verified email address on your Resend account — set `CONTACT_TO_EMAIL` to that same address.
3. Adding and verifying your own custom sending domain in Resend is optional and can be done later.

---

## f. Vercel Deployment Protection

- Ensure **Production** is publicly accessible (**Project Settings → Deployment Protection**: do **not** put Vercel Authentication or a password gate in front of Production, otherwise visitors, search crawlers, `/sitemap.xml`, and `/robots.txt` are blocked).
- Keeping Deployment Protection enabled on **Preview** deployments is recommended.

---

## g. Adding a Custom Domain (Optional)

1. In Vercel **Project Settings → Domains**, add your domain and configure the DNS `A` / `CNAME` records shown by Vercel.
2. Wait for Vercel to issue the TLS/HTTPS certificate.
3. Update **`NEXT_PUBLIC_SITE_URL`** in Vercel to `https://yourdomain.com` (no trailing slash).
4. Add your custom domain to **Cloudflare Turnstile → Hostname Management**.
5. Edit `public/.well-known/security.txt` and uncomment/add the `Canonical:` line with your live URL:
   ```text
   Canonical: https://yourdomain.com/.well-known/security.txt
   ```
6. Commit the `security.txt` change, push to `main`, and trigger a **Redeploy** in Vercel so `NEXT_PUBLIC_SITE_URL` updates canonical links, sitemap, Open Graph URLs, and API `Origin` checks.

### HSTS Preload Note

Production responses include `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload`. **Never** submit a `*.vercel.app` subdomain to `hstspreload.org`. Only submit a custom apex domain after verifying every subdomain serves HTTPS cleanly.

### Rate Limiting Note

On Vercel serverless functions, `src/lib/rateLimit.ts` stores sliding-window counters in per-instance memory, so limits are approximate across warm function instances. Turnstile verification, per-email/global caps, and honeypot/timing guards still protect your inbox. If high-volume traffic later needs strict cross-instance counters, replace `defaultRateLimiter` behind its existing `RateLimiter` interface with a shared store such as Upstash Redis.

---

## h. First-Day Checks & Rollback Guide

After deploying, verify on the live URL:

- `/` and `/projects` load cleanly with no console/CSP errors.
- `/robots.txt`, `/sitemap.xml`, `/opengraph-image`, and `/.well-known/security.txt` return HTTP `200`.
- Turnstile widget appears above **Send Message**, and submitting a real test message delivers an email to `CONTACT_TO_EMAIL`.

**Rollback if something breaks:**

- Go to **Vercel Dashboard → Deployments**, open the `...` menu on the last known-good deployment, and click **Promote to Production** (Instant Rollback).

**Secret rotation if a key ever leaks:**

1. Revoke/delete the compromised key in **Resend** or **Cloudflare Turnstile** immediately and generate a replacement.
2. Update the variable in **Vercel → Environment Variables** (and locally in `.env.local`).
3. Click **Redeploy** in Vercel (and check git history with `npm run check:secrets`).

---

## i. Ongoing Maintenance

- **Update portfolio content:** Edit structured data files under `src/data/` (`site.ts`, `experience.ts`, `projects.ts`, `skills.ts`), then run `npm run lint && npm run typecheck && npm run build`.
- **Yearly security policy renewal:** Update the `Expires:` timestamp in `public/.well-known/security.txt` before `2027-06-30`.
- **Monthly dependency checks:** Run `npm audit` and `npm outdated` locally, test patch updates, and commit `package.json` + `package-lock.json` together.
