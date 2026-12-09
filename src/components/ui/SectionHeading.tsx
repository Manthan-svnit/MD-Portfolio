"use client";

import { forwardRef } from "react";
import { motion } from "framer-motion";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { cn } from "@/lib/utils";

export interface SectionHeadingProps {
  title: string;
  subtitle?: string;
  align?: "center" | "left";
  as?: "h1" | "h2";
  id?: string;
  className?: string;
}

/**
 * Consistent section title with Orbitron display font, neon glow, underline bar, and optional subtitle.
 */
export const SectionHeading = forwardRef<HTMLDivElement, SectionHeadingProps>(
  function SectionHeading({ title, subtitle, align = "center", as = "h2", id, className }, ref) {
    const reducedMotion = useReducedMotion();
    const HeadingTag = as;

    const wrapperClasses = cn(
      "flex flex-col",
      align === "center" ? "items-center text-center" : "items-start text-left",
      className,
    );

    const content = (
      <>
        <HeadingTag id={id} className="font-display text-glow font-bold text-[var(--text)]">
          {title}
        </HeadingTag>
        <span aria-hidden="true" className="neon-underline mt-3" />
        {subtitle ? (
          <p
            className={cn(
              "mt-4 max-w-2xl text-sm text-[var(--text-muted)] sm:text-base",
              align === "center" && "mx-auto",
            )}
          >
            {subtitle}
          </p>
        ) : null}
      </>
    );

    if (reducedMotion) {
      return (
        <div ref={ref} className={wrapperClasses}>
          {content}
        </div>
      );
    }

    return (
      <motion.div
        ref={ref}
        className={wrapperClasses}
        initial={{ opacity: 1, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.1 }}
        transition={{ duration: 0.45, ease: "easeOut" }}
      >
        {content}
      </motion.div>
    );
  },
);
