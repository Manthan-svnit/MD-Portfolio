"use client";

import { useEffect, useState } from "react";

interface ViewportState {
  width: number;
  height: number;
  dpr: number;
  breakpoint: string;
}

function getBreakpoint(width: number): string {
  if (width >= 1536) return "2xl";
  if (width >= 1280) return "xl";
  if (width >= 1024) return "lg";
  if (width >= 768) return "md";
  if (width >= 640) return "sm";
  return "base";
}

function readViewportState(): ViewportState {
  const width = window.innerWidth;
  const height = window.innerHeight;
  const dpr = Math.round(window.devicePixelRatio * 100) / 100;
  return {
    width,
    height,
    dpr,
    breakpoint: getBreakpoint(width),
  };
}

/**
 * Development-only viewport inspector shown only when `?debug` is present in the
 * query string. Never mounted in production builds.
 */
export function ViewportDebugBadge() {
  const [state, setState] = useState<ViewportState | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (!params.has("debug")) {
      return undefined;
    }

    const update = () => {
      setState(readViewportState());
    };

    update();
    window.addEventListener("resize", update, { passive: true });
    const mq = window.matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`);
    mq.addEventListener("change", update);

    return () => {
      window.removeEventListener("resize", update);
      mq.removeEventListener("change", update);
    };
  }, []);

  if (!state) {
    return null;
  }

  return (
    <aside
      aria-label="Viewport debug info"
      className="pointer-events-none fixed bottom-3 left-3 z-[var(--z-menu)] rounded-md border border-[var(--border-strong)] bg-[var(--surface-strong)] px-2.5 py-1 font-mono text-xs text-[var(--neon)] shadow-[var(--glow-sm)]"
    >
      {state.width}x{state.height} · DPR {state.dpr} · {state.breakpoint}
    </aside>
  );
}
