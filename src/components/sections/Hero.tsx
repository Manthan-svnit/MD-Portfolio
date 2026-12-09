"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ChevronDown, FileText, Mail } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { GithubIcon, LinkedinIcon } from "@/components/ui/icons";
import { NeonButton } from "@/components/ui/NeonButton";
import { siteConfig } from "@/data/site";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { useIntroDone } from "@/lib/intro";
import { scrollToSection } from "@/lib/scroll";
import { cn } from "@/lib/utils";

const HERO_MAX_WAIT_MS = 4000;

/**
 * Full-viewport Hero section with intro-coordinated per-letter reveal,
 * neon glow typography, action buttons, social links, and scroll cue.
 */
export function Hero() {
  const reducedMotion = useReducedMotion();
  const introDone = useIntroDone();
  const [fallbackReady, setFallbackReady] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setFallbackReady(true);
    }, HERO_MAX_WAIT_MS);
    return () => window.clearTimeout(timer);
  }, []);

  const ready = reducedMotion || introDone || fallbackReady;
  const nameWords = siteConfig.name.split(" ");

  const githubUrl = siteConfig.socials.find((s) => s.label === "GitHub")?.url;
  const linkedinUrl = siteConfig.socials.find((s) => s.label === "LinkedIn")?.url;

  let letterCursor = 0;

  return (
    <section
      id="home"
      aria-labelledby="hero-heading"
      className="relative flex min-h-[calc(100dvh-var(--nav-height))] w-full scroll-mt-20 flex-col items-center justify-center py-10 text-center sm:py-16 [@media(max-height:519px)]:py-4"
    >
      {/* Faint radial-masked background grid behind hero content */}
      <div
        aria-hidden="true"
        className="bg-grid pointer-events-none absolute inset-0 -z-10 [mask-image:radial-gradient(ellipse_at_center,black_20%,transparent_72%)]"
      />

      <Container className="flex max-w-4xl flex-col items-center">
        <h1 id="hero-heading" className="flex max-w-full flex-col items-center gap-3">
          <span className="sr-only">
            {siteConfig.introLine} {siteConfig.name}
          </span>

          {reducedMotion ? (
            <span
              aria-hidden="true"
              className="font-display text-sm font-medium tracking-[0.25em] text-[var(--neon)] uppercase sm:text-base"
            >
              {siteConfig.introLine}
            </span>
          ) : (
            <motion.span
              aria-hidden="true"
              initial={{ opacity: 0, y: 12 }}
              animate={ready ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
              transition={{ duration: 0.4, ease: "easeOut" }}
              className="font-display text-sm font-medium tracking-[0.25em] text-[var(--neon)] uppercase sm:text-base"
            >
              {siteConfig.introLine}
            </motion.span>
          )}

          {/* Solid neon-white letters with animated neon glow so per-letter transforms never break gradient clipping */}
          <span
            aria-hidden="true"
            className={cn(
              "font-display text-glow flex max-w-full flex-col items-center justify-center gap-x-[0.35em] gap-y-1 font-bold tracking-[0.04em] text-[var(--text)] md:flex-row",
              !reducedMotion && ready && "animate-[hero-glow-pulse_4s_ease-in-out_infinite]",
            )}
            style={{
              fontSize: "clamp(1.85rem, min(8.2vw, 10dvh), 5.25rem)",
              lineHeight: 1.08,
            }}
          >
            {nameWords.map((word) => (
              <span key={word} className="inline-block whitespace-nowrap">
                {Array.from(word).map((char) => {
                  const charIndex = letterCursor;
                  letterCursor += 1;

                  if (reducedMotion) {
                    return (
                      <span key={`${word}-${charIndex}`} className="inline-block">
                        {char}
                      </span>
                    );
                  }

                  return (
                    <motion.span
                      key={`${word}-${charIndex}`}
                      className="inline-block"
                      initial={{ opacity: 0, y: 20 }}
                      animate={
                        ready
                          ? {
                              opacity: 1,
                              y: 0,
                              textShadow: [
                                "0 0 24px var(--neon), 0 0 48px var(--neon-glow)",
                                "0 0 12px var(--neon-glow), 0 0 28px rgba(0, 212, 255, 0.22)",
                              ],
                            }
                          : { opacity: 0, y: 20 }
                      }
                      transition={{
                        duration: 0.42,
                        delay: ready ? 0.25 + charIndex * 0.035 : 0,
                        ease: "easeOut",
                      }}
                    >
                      {char}
                    </motion.span>
                  );
                })}
              </span>
            ))}
          </span>
        </h1>

        {reducedMotion ? (
          <div className="mt-4 flex flex-col items-center gap-4">
            <p
              className="font-medium tracking-wide text-[var(--text-muted)]"
              style={{ fontSize: "clamp(1rem, 2.2vw + 0.5rem, 1.75rem)" }}
            >
              {siteConfig.tagline}
            </p>
            <span aria-hidden="true" className="neon-underline w-24" />
          </div>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={ready ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
            transition={{ duration: 0.45, delay: ready ? 0.95 : 0, ease: "easeOut" }}
            className="mt-4 flex flex-col items-center gap-4"
          >
            <p
              className="font-medium tracking-wide text-[var(--text-muted)]"
              style={{ fontSize: "clamp(1rem, 2.2vw + 0.5rem, 1.75rem)" }}
            >
              {siteConfig.tagline}
            </p>
            <span aria-hidden="true" className="neon-underline w-24" />
          </motion.div>
        )}

        {/* Action Buttons */}
        {reducedMotion ? (
          <div className="mt-8 flex w-full flex-col items-center justify-center gap-4 sm:w-auto sm:flex-row [@media(max-height:519px)]:mt-4">
            <NeonButton
              href={siteConfig.resumePath}
              external
              variant="primary"
              size="lg"
              icon={<FileText className="h-4 w-4" />}
              className="w-full max-w-xs sm:w-auto"
            >
              View Resume
            </NeonButton>
            <NeonButton
              variant="outline"
              size="lg"
              icon={<Mail className="h-4 w-4" />}
              onClick={() => scrollToSection("contact")}
              className="w-full max-w-xs sm:w-auto"
            >
              Get In Touch
            </NeonButton>
          </div>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={ready ? { opacity: 1, y: 0 } : { opacity: 0, y: 14 }}
            transition={{ duration: 0.45, delay: ready ? 1.18 : 0, ease: "easeOut" }}
            className="mt-8 flex w-full flex-col items-center justify-center gap-4 sm:w-auto sm:flex-row [@media(max-height:519px)]:mt-4"
          >
            <NeonButton
              href={siteConfig.resumePath}
              external
              variant="primary"
              size="lg"
              icon={<FileText className="h-4 w-4" />}
              className="w-full max-w-xs sm:w-auto"
            >
              View Resume
            </NeonButton>
            <NeonButton
              variant="outline"
              size="lg"
              icon={<Mail className="h-4 w-4" />}
              onClick={() => scrollToSection("contact")}
              className="w-full max-w-xs sm:w-auto"
            >
              Get In Touch
            </NeonButton>
          </motion.div>
        )}

        {/* Social Links & Scroll Cue */}
        {reducedMotion ? (
          <div className="mt-7 flex flex-col items-center gap-6 [@media(max-height:519px)]:mt-4 [@media(max-height:519px)]:gap-2">
            <div className="flex items-center justify-center gap-3">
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
            </div>

            <button
              type="button"
              onClick={() => scrollToSection("journey")}
              aria-label="Scroll to the next section"
              className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full text-[var(--neon)] transition-colors hover:bg-[var(--neon-soft)] [@media(max-height:519px)]:hidden"
            >
              <ChevronDown className="h-6 w-6" aria-hidden="true" />
            </button>
          </div>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={ready ? { opacity: 1, y: 0 } : { opacity: 0, y: 10 }}
            transition={{ duration: 0.4, delay: ready ? 1.38 : 0, ease: "easeOut" }}
            className="mt-7 flex flex-col items-center gap-6 [@media(max-height:519px)]:mt-4 [@media(max-height:519px)]:gap-2"
          >
            <div className="flex items-center justify-center gap-3">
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
            </div>

            <button
              type="button"
              onClick={() => scrollToSection("journey")}
              aria-label="Scroll to the next section"
              className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full text-[var(--neon)] transition-colors hover:bg-[var(--neon-soft)] [@media(max-height:519px)]:hidden"
            >
              <ChevronDown
                className="h-6 w-6 animate-[float_3s_ease-in-out_infinite]"
                aria-hidden="true"
              />
            </button>
          </motion.div>
        )}
      </Container>
    </section>
  );
}
