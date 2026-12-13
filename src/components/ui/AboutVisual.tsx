"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { cn } from "@/lib/utils";

export interface AboutVisualProps {
  hasPhoto: boolean;
  initials: string;
  isDev: boolean;
}

/**
 * 4:5 portrait frame with glowing neon border, HUD corners, bottom vignette,
 * monogram fallback when no photo exists or fails to load, and a smooth orbiting ring (static under reduced motion).
 */
export function AboutVisual({ hasPhoto, initials, isDev }: AboutVisualProps) {
  const reducedMotion = useReducedMotion();
  const [imgFailed, setImgFailed] = useState(false);
  const imgElRef = useRef<HTMLImageElement | null>(null);

  const handleImgRef = useCallback((node: HTMLImageElement | null) => {
    imgElRef.current = node;
    if (node && node.complete && node.naturalWidth === 0) {
      setImgFailed(true);
    }
  }, []);

  useEffect(() => {
    const node = imgElRef.current;
    if (node && node.complete && node.naturalWidth === 0) {
      setImgFailed(true);
    }
  }, []);

  const showPhoto = hasPhoto && !imgFailed;

  const frame = (
    <div className="relative flex max-w-full items-center justify-center overflow-x-clip p-4 sm:p-6">
      {/* Orbiting ring wrapper */}
      <div
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute top-1/2 left-1/2 aspect-square w-[112%] -translate-x-1/2 -translate-y-1/2 rounded-full border border-[var(--border)]/45",
          reducedMotion && "hidden",
        )}
      >
        <div
          className={cn(
            "relative h-full w-full rounded-full",
            !reducedMotion && "animate-[orbit_14s_linear_infinite]",
          )}
        >
          <span className="absolute -top-3.5 left-1/2 h-7 w-7 -translate-x-1/2 rounded-full border-2 border-[var(--neon)] bg-[var(--bg)]/50 shadow-[var(--glow-sm)]" />
        </div>
      </div>

      {/* Photo / Monogram Frame */}
      <div className="hud-corners relative aspect-[4/5] w-[clamp(12rem,56vw,21rem)] overflow-visible rounded-2xl border-[1.5px] border-[var(--border-strong)] shadow-[var(--glow-md)] lg:w-[24rem]">
        {/* Reduced-motion fixed corner ring */}
        {reducedMotion ? (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -top-3.5 -right-3.5 z-20 h-7 w-7 rounded-full border-2 border-[var(--neon)] bg-[var(--bg)]/70 shadow-[var(--glow-sm)]"
          />
        ) : null}

        <div className="relative h-full w-full overflow-hidden rounded-[inherit]">
          {showPhoto ? (
            <Image
              ref={handleImgRef}
              src="/images/profile.webp"
              alt="Portrait of Manthan Dhangar"
              fill
              sizes="(min-width: 1024px) 24rem, (min-width: 600px) 21rem, 56vw"
              quality={80}
              onError={() => setImgFailed(true)}
              className="object-cover object-top"
            />
          ) : (
            <div className="glass flex h-full w-full flex-col items-center justify-center rounded-none border-0 px-4 text-center">
              <span
                aria-hidden="true"
                className="font-display text-glow font-bold tracking-[0.18em] text-[var(--neon)] select-none"
                style={{ fontSize: "clamp(3rem, 10vw, 4.5rem)", lineHeight: 1.05 }}
              >
                {initials}
              </span>
              <span className="sr-only">Portrait of Manthan Dhangar</span>
              {!hasPhoto && isDev ? (
                <p className="mt-3 max-w-[14rem] text-xs text-[var(--text-muted)]">
                  Add your photo at public/images/profile.webp
                </p>
              ) : null}
            </div>
          )}

          {/* Subtle bottom vignette */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-[var(--bg)]/85 to-transparent"
          />
        </div>
      </div>
    </div>
  );

  if (reducedMotion) {
    return frame;
  }

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.96 }}
      whileInView={{ opacity: 1, scale: 1 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{ duration: 0.5, ease: "easeOut" }}
    >
      {frame}
    </motion.div>
  );
}
