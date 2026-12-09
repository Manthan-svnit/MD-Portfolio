"use client";

import { useEffect, useRef } from "react";
import { animate, useInView } from "framer-motion";
import { useReducedMotion } from "@/hooks/useReducedMotion";

export interface AnimatedCounterProps {
  value: number;
  suffix?: string;
  ariaLabel: string;
}

/**
 * Counts up from 0 to `value` once when entering the viewport, writing directly
 * to `textContent` with zero React re-renders per frame and zero layout shift.
 */
export function AnimatedCounter({ value, suffix = "", ariaLabel }: AnimatedCounterProps) {
  const reducedMotion = useReducedMotion();
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const valueRef = useRef<HTMLSpanElement | null>(null);
  const inView = useInView(wrapperRef, { once: true, amount: 0.4 });
  const hasAnimatedRef = useRef(false);

  useEffect(() => {
    const el = valueRef.current;
    if (!el) return;

    if (reducedMotion) {
      el.textContent = `${value}${suffix}`;
      return;
    }

    if (!inView || hasAnimatedRef.current) return;
    hasAnimatedRef.current = true;

    const controls = animate(0, value, {
      duration: 1.2,
      ease: "easeOut",
      onUpdate(latest) {
        if (valueRef.current) {
          valueRef.current.textContent = `${Math.round(latest)}${suffix}`;
        }
      },
      onComplete() {
        if (valueRef.current) {
          valueRef.current.textContent = `${value}${suffix}`;
        }
      },
    });

    return () => {
      controls.stop();
    };
  }, [inView, reducedMotion, suffix, value]);

  return (
    <div ref={wrapperRef} className="inline-flex items-baseline">
      <span className="sr-only">{ariaLabel}</span>
      <span
        ref={valueRef}
        aria-hidden="true"
        className="font-display text-glow text-4xl font-bold tracking-tight text-[var(--neon)]"
      >
        {value}
        {suffix}
      </span>
    </div>
  );
}
