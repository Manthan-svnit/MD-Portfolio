"use client";

import { forwardRef, type MouseEvent, type ReactNode } from "react";
import Link from "next/link";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { cn } from "@/lib/utils";

type NeonButtonVariant = "primary" | "outline" | "ghost";
type NeonButtonSize = "sm" | "md" | "lg";

export interface NeonButtonProps {
  variant?: NeonButtonVariant;
  size?: NeonButtonSize;
  icon?: ReactNode;
  iconRight?: ReactNode;
  href?: string;
  external?: boolean;
  disabled?: boolean;
  loading?: boolean;
  type?: "button" | "submit" | "reset";
  onClick?: (event: MouseEvent<HTMLElement>) => void;
  children?: ReactNode;
  className?: string;
  "aria-label"?: string;
}

const variantClasses: Record<NeonButtonVariant, string> = {
  primary:
    "bg-[image:var(--gradient-neon)] text-[var(--bg)] font-semibold shadow-[var(--glow-sm)] hover:shadow-[var(--glow-md)]",
  outline:
    "border border-[var(--border-strong)] bg-transparent text-[var(--neon)] font-medium hover:bg-[var(--neon-soft)] hover:shadow-[var(--glow-sm)]",
  ghost:
    "bg-transparent text-[var(--text)] font-medium hover:text-[var(--neon)] hover:[text-shadow:var(--glow-sm)] after:pointer-events-none after:absolute after:right-3 after:bottom-1.5 after:left-3 after:h-0.5 after:origin-left after:scale-x-0 after:rounded-full after:bg-[image:var(--gradient-neon)] after:shadow-[var(--glow-sm)] after:transition-transform after:duration-200 hover:after:scale-x-100",
};

const sizeClasses: Record<NeonButtonSize, string> = {
  sm: "min-h-11 px-4 py-2 text-sm gap-2",
  md: "min-h-11 px-6 py-2.5 text-sm sm:text-base gap-2.5",
  lg: "min-h-12 px-7 py-3 text-base gap-3",
};

/**
 * Accessible neon action button supporting internal links, external links, loading state, and press feedback.
 */
export const NeonButton = forwardRef<HTMLElement, NeonButtonProps>(function NeonButton(
  {
    variant = "primary",
    size = "md",
    icon,
    iconRight,
    href,
    external = false,
    disabled = false,
    loading = false,
    type = "button",
    onClick,
    children,
    className,
    "aria-label": ariaLabel,
  },
  ref,
) {
  const reducedMotion = useReducedMotion();
  const isDisabled = disabled || loading;

  const classes = cn(
    "relative inline-flex items-center justify-center rounded-lg transition-[box-shadow,background-color,color,border-color,transform,opacity] duration-200 select-none",
    variantClasses[variant],
    sizeClasses[size],
    !reducedMotion && !isDisabled && "active:scale-[0.97]",
    isDisabled && "cursor-not-allowed opacity-50",
    href && isDisabled && "pointer-events-none",
    className,
  );

  const content = (
    <>
      {loading ? (
        <span
          aria-hidden="true"
          className="h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-current border-t-transparent"
        />
      ) : icon ? (
        <span aria-hidden="true" className="inline-flex shrink-0 items-center">
          {icon}
        </span>
      ) : null}
      <span>{children}</span>
      {iconRight ? (
        <span aria-hidden="true" className="inline-flex shrink-0 items-center">
          {iconRight}
        </span>
      ) : null}
    </>
  );

  const handleLinkClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (isDisabled) {
      event.preventDefault();
      return;
    }
    onClick?.(event);
  };

  if (href) {
    if (external) {
      return (
        <a
          ref={ref as never}
          href={isDisabled ? undefined : href}
          target="_blank"
          rel="noopener noreferrer"
          aria-disabled={isDisabled || undefined}
          aria-busy={loading || undefined}
          aria-label={ariaLabel}
          tabIndex={isDisabled ? -1 : undefined}
          onClick={handleLinkClick}
          className={classes}
        >
          {content}
        </a>
      );
    }

    return (
      <Link
        ref={ref as never}
        href={href}
        aria-disabled={isDisabled || undefined}
        aria-busy={loading || undefined}
        aria-label={ariaLabel}
        tabIndex={isDisabled ? -1 : undefined}
        onClick={handleLinkClick}
        className={classes}
      >
        {content}
      </Link>
    );
  }

  return (
    <button
      ref={ref as never}
      type={type}
      disabled={disabled}
      aria-disabled={isDisabled || undefined}
      aria-busy={loading || undefined}
      aria-label={ariaLabel}
      onClick={(event) => {
        if (isDisabled) {
          event.preventDefault();
          return;
        }
        onClick?.(event);
      }}
      className={classes}
    >
      {content}
    </button>
  );
});
