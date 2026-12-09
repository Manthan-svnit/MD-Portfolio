"use client";

import { forwardRef, type ReactNode } from "react";
import { motion } from "framer-motion";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { cn } from "@/lib/utils";

type GlassCardElement = "div" | "article" | "li" | "section";
type GlassCardPadding = "sm" | "md" | "lg";

export interface GlassCardProps {
  children?: ReactNode;
  className?: string;
  hoverGlow?: boolean;
  as?: GlassCardElement;
  padding?: GlassCardPadding;
  animate?: boolean;
}

const paddingClasses: Record<GlassCardPadding, string> = {
  sm: "p-3.5 sm:p-4",
  md: "p-4 sm:p-6",
  lg: "p-5 sm:p-8",
};

const motionComponents = {
  div: motion.div,
  article: motion.article,
  li: motion.li,
  section: motion.section,
} as const;

/**
 * Glassmorphic container card with optional neon hover glow and reduced-motion-aware entrance.
 */
export const GlassCard = forwardRef<HTMLElement, GlassCardProps>(function GlassCard(
  { children, className, hoverGlow = true, as = "div", padding = "md", animate = true },
  ref,
) {
  const reducedMotion = useReducedMotion();
  const classes = cn("glass", hoverGlow && "glass-hover", paddingClasses[padding], className);

  if (!animate || reducedMotion) {
    const Component = as;
    return (
      <Component ref={ref as never} className={classes}>
        {children}
      </Component>
    );
  }

  const MotionComponent = motionComponents[as];
  return (
    <MotionComponent
      ref={ref as never}
      className={classes}
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{ duration: 0.45, ease: "easeOut" }}
    >
      {children}
    </MotionComponent>
  );
});
