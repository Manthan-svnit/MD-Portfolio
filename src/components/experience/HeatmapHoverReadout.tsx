"use client";

import { useRef, type PointerEvent, type ReactNode } from "react";

export interface HeatmapHoverReadoutProps {
  defaultText: string;
  children: ReactNode;
}

/**
 * Lightweight hover readout using event delegation and a DOM ref (zero per-move React state).
 */
export function HeatmapHoverReadout({ defaultText, children }: HeatmapHoverReadoutProps) {
  const readoutRef = useRef<HTMLParagraphElement | null>(null);

  const handlePointerOver = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "touch") {
      return;
    }
    const target = event.target as HTMLElement | null;
    const cell = target?.closest<HTMLElement>("[data-heat-label]");
    if (!cell || !readoutRef.current) {
      return;
    }
    const label = cell.dataset.heatLabel;
    if (label) {
      readoutRef.current.textContent = label;
    }
  };

  const handlePointerLeave = () => {
    if (readoutRef.current) {
      readoutRef.current.textContent = defaultText;
    }
  };

  return (
    <div onPointerOver={handlePointerOver} onPointerLeave={handlePointerLeave}>
      {children}
      <p
        ref={readoutRef}
        aria-hidden="true"
        className="font-mono-tech mt-2 min-h-[1rem] truncate text-xs text-[var(--text-muted)]"
      >
        {defaultText}
      </p>
    </div>
  );
}
