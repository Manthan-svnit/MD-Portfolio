"use client";

import { useCallback, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { siteConfig } from "@/data/site";
import { getIntroState, setIntroState, subscribeIntro } from "@/lib/intro";
import { cn } from "@/lib/utils";
import { useSyncExternalStore } from "react";

const STORAGE_KEY = "md-intro-seen";
const HOLD_END_MS = 2250;
const TOTAL_DONE_MS = 2850;

// Preserves the initial page-load decision across React StrictMode double-mounts
let initialLoadPlayDecision: boolean | null = null;

function getServerSnapshot() {
  return "pending" as const;
}

function setPageInert(inert: boolean) {
  const targets = [
    document.querySelector("header"),
    document.getElementById("main"),
    document.querySelector("footer"),
  ];
  for (const el of targets) {
    if (!el) continue;
    if (inert) {
      el.setAttribute("inert", "");
    } else {
      el.removeAttribute("inert");
    }
  }
}

/**
 * Full-screen hand-drawn "MD" neon SVG intro loader.
 * Plays once per session on "/", supports skip/Escape/Enter, reduced-motion skip,
 * deep-link skip, `?intro` replay, and a 6s pure-CSS no-JS failsafe.
 */
export function IntroLoader() {
  const pathname = usePathname();
  const introState = useSyncExternalStore(subscribeIntro, getIntroState, getServerSnapshot);
  const [exiting, setExiting] = useState(false);

  const isHome = pathname === "/";

  const releaseLocksAndDone = useCallback(() => {
    document.documentElement.classList.remove("intro-active");
    setPageInert(false);
    setIntroState("done");
  }, []);

  useEffect(() => {
    if (!isHome) {
      releaseLocksAndDone();
      return;
    }

    if (getIntroState() === "done") {
      return;
    }

    if (initialLoadPlayDecision === null) {
      const forceIntro = window.location.search.includes("intro");
      let alreadySeen = false;
      try {
        alreadySeen = window.sessionStorage.getItem(STORAGE_KEY) === "1";
      } catch {
        alreadySeen = false;
      }
      const hasDeepHash = Boolean(window.location.hash && window.location.hash !== "#home");
      const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      initialLoadPlayDecision = forceIntro || (!alreadySeen && !hasDeepHash && !prefersReduced);
    }

    if (!initialLoadPlayDecision) {
      releaseLocksAndDone();
      return;
    }

    try {
      window.sessionStorage.setItem(STORAGE_KEY, "1");
    } catch {
      // Ignore blocked storage
    }

    document.documentElement.classList.add("intro-active");
    setPageInert(true);
    setIntroState("playing");

    const exitTimer = window.setTimeout(() => {
      setExiting(true);
    }, HOLD_END_MS);

    let onKeyDown: ((event: KeyboardEvent) => void) | null = null;

    const doneTimer = window.setTimeout(() => {
      if (onKeyDown) {
        window.removeEventListener("keydown", onKeyDown);
      }
      releaseLocksAndDone();
    }, TOTAL_DONE_MS);

    onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" || event.key === "Enter") {
        event.preventDefault();
        window.clearTimeout(exitTimer);
        window.clearTimeout(doneTimer);
        if (onKeyDown) {
          window.removeEventListener("keydown", onKeyDown);
        }
        releaseLocksAndDone();
      }
    };

    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.clearTimeout(exitTimer);
      window.clearTimeout(doneTimer);
      if (onKeyDown) {
        window.removeEventListener("keydown", onKeyDown);
      }
      document.documentElement.classList.remove("intro-active");
      setPageInert(false);
    };
  }, [isHome, releaseLocksAndDone]);

  if (!isHome || introState === "done") {
    return null;
  }

  const isPlaying = introState === "playing";

  return (
    <motion.div
      role="status"
      aria-live="polite"
      onClick={isPlaying ? releaseLocksAndDone : undefined}
      initial={false}
      animate={exiting ? { opacity: 0, scale: 1.04 } : { opacity: 1, scale: 1 }}
      transition={{ duration: 0.6, ease: "easeInOut" }}
      className={cn(
        "fixed inset-0 z-[var(--z-loader)] flex flex-col items-center justify-center bg-[var(--bg)] px-4 select-none print:hidden",
        !isPlaying && "intro-failsafe",
      )}
    >
      <span className="sr-only">Loading portfolio</span>

      <div className="flex flex-col items-center gap-4">
        <svg
          viewBox="0 0 400 220"
          aria-hidden="true"
          fill="none"
          className="text-neon h-auto w-[clamp(180px,45vw,360px)]"
          style={{
            filter: "drop-shadow(0 0 6px var(--neon-glow)) drop-shadow(0 0 18px var(--neon-glow))",
          }}
        >
          {/* Letter M */}
          <motion.path
            d="M 40 170 C 44 120, 50 76, 62 42 C 74 84, 90 128, 104 156 C 118 126, 134 84, 152 44 C 158 88, 160 134, 158 172"
            stroke="currentColor"
            strokeWidth={7}
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={{ pathLength: 0, opacity: 0 }}
            animate={isPlaying ? { pathLength: 1, opacity: 1 } : { pathLength: 0, opacity: 0 }}
            transition={{ duration: 0.8, delay: 0, ease: "easeInOut" }}
          />
          {/* Letter D */}
          <motion.path
            d="M 212 46 C 210 88, 210 132, 212 172 C 272 176, 326 150, 326 108 C 326 64, 272 44, 206 52"
            stroke="currentColor"
            strokeWidth={7}
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={{ pathLength: 0, opacity: 0 }}
            animate={isPlaying ? { pathLength: 1, opacity: 1 } : { pathLength: 0, opacity: 0 }}
            transition={{ duration: 0.8, delay: 0.7, ease: "easeInOut" }}
          />
          {/* Underline flourish */}
          <motion.path
            d="M 28 196 C 122 206, 232 204, 368 190"
            stroke="currentColor"
            strokeWidth={6}
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={{ pathLength: 0, opacity: 0 }}
            animate={isPlaying ? { pathLength: 1, opacity: 1 } : { pathLength: 0, opacity: 0 }}
            transition={{ duration: 0.5, delay: 1.4, ease: "easeInOut" }}
          />
        </svg>

        <motion.p
          initial={{ opacity: 0, y: 6 }}
          animate={isPlaying ? { opacity: 1, y: 0 } : { opacity: 0, y: 6 }}
          transition={{ duration: 0.45, delay: 1.2, ease: "easeOut" }}
          className="font-display text-xs tracking-[0.28em] text-[var(--text-muted)] uppercase sm:text-sm"
        >
          {siteConfig.name}
        </motion.p>
      </div>

      {isPlaying ? (
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            releaseLocksAndDone();
          }}
          className="intro-skip-reveal font-display fixed bottom-[max(1.5rem,env(safe-area-inset-bottom))] left-1/2 inline-flex min-h-11 min-w-11 -translate-x-1/2 items-center justify-center rounded-lg px-4 py-2 text-xs tracking-[0.18em] text-[var(--text-muted)] uppercase transition-colors hover:text-[var(--neon)]"
        >
          Skip intro
        </button>
      ) : null}
    </motion.div>
  );
}
