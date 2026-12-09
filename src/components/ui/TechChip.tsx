import { forwardRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface TechChipProps {
  label: string;
  icon?: ReactNode;
  as?: "span" | "li";
  className?: string;
}

/**
 * Glassmorphic neon technology pill/chip with a 44px minimum touch height.
 */
export const TechChip = forwardRef<HTMLElement, TechChipProps>(function TechChip(
  { label, icon, as = "span", className },
  ref,
) {
  const Component = as;
  return (
    <Component
      ref={ref as never}
      className={cn(
        "glass inline-flex min-h-11 items-center gap-2 rounded-full border border-[var(--border)] px-4 py-2 text-sm text-[var(--text)] transition-[border-color,box-shadow] duration-200 hover:border-[var(--border-strong)] hover:shadow-[var(--glow-sm)]",
        className,
      )}
    >
      {icon ? (
        <span aria-hidden="true" className="inline-flex shrink-0 items-center text-[var(--neon)]">
          {icon}
        </span>
      ) : null}
      <span>{label}</span>
    </Component>
  );
});
