import { renderProjectIcon } from "@/components/projects/projectIcons";
import { cn } from "@/lib/utils";
import type { ProjectIconKey } from "@/types";

export interface PreviewPlaceholderProps {
  title: string;
  icon: ProjectIconKey;
  compact?: boolean;
  className?: string;
}

/**
 * Blueprint-styled fallback panel shown inside device frames and card thumbnails
 * when a project has no screenshots yet or an image fails to load.
 */
export function PreviewPlaceholder({
  title,
  icon,
  compact = false,
  className,
}: PreviewPlaceholderProps) {
  const shortTitle = title.includes(" – ") ? title.split(" – ", 1)[0] : title;

  return (
    <div
      className={cn(
        "bg-grid relative flex h-full w-full flex-col items-center justify-center overflow-hidden bg-[var(--bg)]/95 px-4 text-center select-none",
        className,
      )}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,var(--neon-soft),transparent_72%)]"
      />
      <span className="sr-only">No preview available for {title}</span>

      <div
        aria-hidden="true"
        className="relative z-10 flex flex-col items-center justify-center gap-2.5"
      >
        <div
          className={cn(
            "flex items-center justify-center rounded-2xl border border-[var(--border)] bg-[var(--surface)]/70 text-[var(--neon)]/35",
            compact ? "h-12 w-12" : "h-16 w-16 sm:h-20 sm:w-20",
          )}
        >
          {renderProjectIcon(icon, compact ? "h-6 w-6" : "h-8 w-8 sm:h-10 sm:w-10")}
        </div>

        <p
          className={cn(
            "font-display font-semibold tracking-wide text-[var(--text)]/85",
            compact ? "text-sm" : "text-base sm:text-lg",
          )}
        >
          {shortTitle}
        </p>

        <p
          className={cn(
            "font-mono-tech tracking-[0.2em] text-[var(--text-muted)] uppercase",
            compact ? "text-[10px]" : "text-xs",
          )}
        >
          PREVIEW COMING SOON
        </p>
      </div>
    </div>
  );
}
