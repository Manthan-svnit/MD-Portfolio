"use client";

import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { cn } from "@/lib/utils";

export interface BootLinesProps {
  statusLabel: string;
  className?: string;
}

/**
 * Decorative three-line monospace terminal boot sequence typed once via CSS steps().
 */
export function BootLines({ statusLabel, className }: BootLinesProps) {
  const reducedMotion = useReducedMotion();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [activated, setActivated] = useState(false);

  useEffect(() => {
    const node = rootRef.current;
    if (!node || reducedMotion) {
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setActivated(true);
          observer.disconnect();
        }
      },
      { threshold: 0.2 },
    );

    observer.observe(node);

    // Failsafe so lines remain visible even if observer is delayed
    const failsafe = window.setTimeout(() => setActivated(true), 3000);

    return () => {
      observer.disconnect();
      window.clearTimeout(failsafe);
    };
  }, [reducedMotion]);

  const showStatic = reducedMotion || activated;

  return (
    <div
      ref={rootRef}
      aria-hidden="true"
      data-boot-active={showStatic ? "true" : "false"}
      className={cn(
        "contact-boot-lines font-mono-tech min-h-[4.25rem] space-y-1 text-xs leading-5 tracking-wider text-[var(--text-muted)] select-none",
        className,
      )}
    >
      <p className="contact-boot-line contact-boot-line-1 mx-auto lg:mx-0">
        &gt; INITIALIZING UPLINK…
      </p>
      <p className="contact-boot-line contact-boot-line-2 mx-auto text-[var(--neon)] lg:mx-0">
        &gt; {statusLabel}
      </p>
      <p className="contact-boot-line contact-boot-line-3 mx-auto lg:mx-0">
        &gt; AWAITING INPUT<span className="contact-boot-cursor">_</span>
      </p>
    </div>
  );
}
