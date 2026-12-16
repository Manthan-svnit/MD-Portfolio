import type { CSSProperties } from "react";
import type { ResolvedHeroChip } from "@/types";

export interface OrbitRingsProps {
  innerChips: ResolvedHeroChip[];
  outerChips: ResolvedHeroChip[];
}

interface RingChipListProps {
  chips: ResolvedHeroChip[];
  radiusVar: string;
  direction: "cw" | "ccw";
  durationClass: string;
}

function RingChips({ chips, radiusVar, direction, durationClass }: RingChipListProps) {
  const count = Math.max(1, chips.length);

  return (
    <div
      className={`ai-orbit-ring pointer-events-none absolute inset-0 rounded-full ${durationClass} ${
        direction === "cw" ? "ai-orbit-cw" : "ai-orbit-ccw"
      }`}
    >
      {chips.map((chip, idx) => {
        const angleDeg = (360 / count) * idx - 90;
        const usedLabel = chip.usedIn.length > 0 ? `Used in: ${chip.usedIn.join(", ")}` : null;

        return (
          <div
            key={chip.name}
            className="ai-orbit-slot hidden sm:block"
            style={
              {
                "--a": `${angleDeg.toFixed(2)}deg`,
                "--r": radiusVar,
              } as CSSProperties
            }
          >
            <div
              className={`ai-orbit-chip-upright ${
                direction === "cw" ? "ai-orbit-counter-cw" : "ai-orbit-counter-ccw"
              }`}
            >
              <div className="ai-orbit-chip glass group relative inline-flex cursor-default items-center gap-1.5 rounded-full border border-[var(--border-strong)] px-2.5 py-1 text-xs font-medium whitespace-nowrap text-[var(--text)] shadow-[var(--glow-sm)] select-none">
                <span
                  aria-hidden="true"
                  className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--neon)] shadow-[var(--glow-sm)]"
                />
                <span className="font-mono-tech text-xs text-[var(--neon)]">{chip.name}</span>

                {usedLabel ? (
                  <span
                    role="presentation"
                    className="ai-chip-tooltip glass-strong pointer-events-none absolute bottom-full left-1/2 z-30 mb-2 -translate-x-1/2 rounded-md border border-[var(--border-strong)] px-2.5 py-1 text-xs whitespace-nowrap text-[var(--text)] opacity-0 shadow-[var(--glow-md)] transition-opacity duration-150"
                  >
                    {usedLabel}
                  </span>
                ) : null}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/**
 * Pure-CSS concentric orbital rings carrying upright project/skill chips.
 * Chips are hidden below `sm` (<640px) and pause smoothly on fine-pointer hover.
 */
export function OrbitRings({ innerChips, outerChips }: OrbitRingsProps) {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-10">
      {/* Outer ring (~86% of scene width so chips stay strictly within viewport bounds) */}
      <div className="ai-orbit-track-outer pointer-events-none absolute inset-[7%] rounded-full">
        <div className="ai-orbit-ticks pointer-events-none absolute inset-0 rounded-full" />
        <RingChips
          chips={outerChips}
          radiusVar="43cqw"
          direction="ccw"
          durationClass="ai-orbit-outer-dur"
        />
      </div>

      {/* Inner ring (~70% of scene width around 62% sphere) */}
      <div className="ai-orbit-track-inner pointer-events-none absolute inset-[15%] rounded-full border border-[var(--border)]">
        <RingChips
          chips={innerChips}
          radiusVar="35cqw"
          direction="cw"
          durationClass="ai-orbit-inner-dur"
        />
      </div>
    </div>
  );
}
