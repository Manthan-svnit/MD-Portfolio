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
  primary: "bg-[image:var(--gradient-neon)] text-[var(--bg)] font-semibold shadow-[var(--glow-sm)]",
  outline: "border border-[var(--border-strong)] bg-transparent text-[var(--neon)] font-medium",
  ghost: "bg-transparent text-[var(--text)] font-medium",
};

const sizeClasses: Record<NeonButtonSize, string> = {
  sm: "min-h-11 px-4 py-2 text-sm gap-2",
  md: "min-h-11 px-6 py-2.5 text-sm sm:text-base gap-2.5",
  lg: "min-h-12 px-7 py-3 text-base gap-3",
};

/**
 * Accessible neon action button supporting internal links, external links, loading state,
 * press feedback, and pure-CSS hover/focus-visible effects via `data-variant`.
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
    "neon-btn relative isolate inline-flex items-center justify-center rounded-lg select-none",
    variantClasses[variant],
    sizeClasses[size],
    isDisabled && "cursor-not-allowed opacity-50",
    href && isDisabled && "pointer-events-none",
    className,
  );

  const content = (
    <>
      {!isDisabled ? (
        <span
          aria-hidden="true"
          className="neon-btn-fx pointer-events-none absolute inset-0 z-0 overflow-hidden rounded-[inherit]"
        >
          {variant === "primary" ? <span className="neon-btn-sheen" /> : null}
          {variant === "outline" ? <span className="neon-btn-fill" /> : null}
          {variant === "ghost" ? <span className="neon-btn-underline" /> : null}
        </span>
      ) : null}
      {loading ? (
        <span
          aria-hidden="true"
          className="relative z-10 h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-current border-t-transparent"
        />
      ) : icon ? (
        <span
          aria-hidden="true"
          className={cn(
            "relative z-10 inline-flex shrink-0 items-center",
            !reducedMotion && !isDisabled && "neon-btn-icon-left",
          )}
        >
          {icon}
        </span>
      ) : null}
      <span className="relative z-10">{children}</span>
      {iconRight ? (
        <span
          aria-hidden="true"
          className={cn(
            "relative z-10 inline-flex shrink-0 items-center",
            !reducedMotion && !isDisabled && "neon-btn-icon-right",
          )}
        >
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
          data-variant={variant}
          data-loading={loading ? "true" : undefined}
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
        data-variant={variant}
        data-loading={loading ? "true" : undefined}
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
      data-variant={variant}
      data-loading={loading ? "true" : undefined}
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
