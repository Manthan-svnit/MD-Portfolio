import { Mail } from "lucide-react";
import { BackToTopButton } from "@/components/layout/BackToTopButton";
import { Container } from "@/components/ui/Container";
import { GithubIcon, LinkedinIcon } from "@/components/ui/icons";
import { siteConfig } from "@/data/site";

/**
 * Site footer with copyright, Next.js credit, social/email links, and back-to-top button.
 */
export function Footer() {
  const currentYear = new Date().getFullYear();
  const githubUrl = siteConfig.socials.find((s) => s.label === "GitHub")?.url;
  const linkedinUrl = siteConfig.socials.find((s) => s.label === "LinkedIn")?.url;

  return (
    <footer
      className="relative z-[var(--z-content)] border-t border-[var(--border)] bg-[var(--bg)]/60 pt-8"
      style={{ paddingBottom: "max(2rem, env(safe-area-inset-bottom))" }}
    >
      <Container className="flex flex-col items-center justify-between gap-6 text-center md:flex-row md:text-left">
        <div className="flex flex-col gap-1">
          <p className="text-sm text-[var(--text)]">
            &copy; {currentYear} {siteConfig.name}
          </p>
          <p className="text-xs text-[var(--text-muted)]">Designed and built with Next.js</p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3">
          {githubUrl ? (
            <a
              href={githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Manthan Dhangar on GitHub"
              className="glass glass-hover inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-[var(--text-muted)] hover:text-[var(--neon)]"
            >
              <GithubIcon size={18} />
            </a>
          ) : null}

          {linkedinUrl ? (
            <a
              href={linkedinUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Manthan Dhangar on LinkedIn"
              className="glass glass-hover inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-[var(--text-muted)] hover:text-[var(--neon)]"
            >
              <LinkedinIcon size={18} />
            </a>
          ) : null}

          <a
            href={`mailto:${siteConfig.email}`}
            aria-label={`Email ${siteConfig.email}`}
            className="glass glass-hover inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-[var(--text-muted)] hover:text-[var(--neon)]"
          >
            <Mail className="h-[18px] w-[18px]" aria-hidden="true" />
          </a>

          <BackToTopButton />
        </div>
      </Container>
    </footer>
  );
}
