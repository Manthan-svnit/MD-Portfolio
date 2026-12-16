import type { HeroSceneConfig } from "@/types";

export interface HudLabelsProps {
  config: HeroSceneConfig;
}

/**
 * Decorative radar sweep wedge, L-shaped corner brackets, and monospace HUD telemetry labels.
 */
export function HudLabels({ config }: HudLabelsProps) {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0">
      {/* Rotating 60-degree conic radar sweep clipped strictly to the outer ring */}
      <div className="pointer-events-none absolute inset-[7%] overflow-hidden rounded-full">
        <div className="ai-radar-sweep h-full w-full rounded-full" />
      </div>

      {/* Bounding square corner brackets */}
      <div className="ai-core-brackets pointer-events-none absolute inset-0" />

      {/* Top-left status indicator */}
      <div className="font-mono-tech absolute top-2 left-2.5 inline-flex items-center gap-1.5 text-[11px] tracking-[0.18em] text-[var(--neon)]/80 uppercase select-none">
        <span className="ai-hud-dot h-1.5 w-1.5 rounded-full bg-[var(--neon)] shadow-[var(--glow-sm)]" />
        <span>{config.statusLabel}</span>
      </div>

      {/* Bottom telemetry labels (hidden below sm to avoid crowding narrow layouts) */}
      <span className="font-mono-tech absolute bottom-2 left-2.5 hidden text-[11px] tracking-[0.16em] text-[var(--text-muted)]/85 uppercase select-none sm:inline-block">
        {config.coreLabel}
      </span>

      <span className="font-mono-tech absolute right-2.5 bottom-2 hidden text-[11px] tracking-[0.16em] text-[var(--text-muted)]/85 uppercase select-none sm:inline-block">
        {config.scanLabel}
      </span>
    </div>
  );
}
