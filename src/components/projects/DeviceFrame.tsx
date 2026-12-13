"use client";

import { useEffect, useRef, useSyncExternalStore, type ReactNode } from "react";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { cn } from "@/lib/utils";

const FINE_POINTER_QUERY = "(hover: hover) and (pointer: fine)";
const FORCED_COLORS_QUERY = "(forced-colors: active)";
const MAX_TILT_DEG = 3;

function subscribeMedia(query: string, callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const mq = window.matchMedia(query);
  mq.addEventListener("change", callback);
  return () => mq.removeEventListener("change", callback);
}

function getMediaSnapshot(query: string): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia(query).matches;
}

function getServerSnapshot(): boolean {
  return false;
}

export interface DeviceFrameProps {
  device: "laptop" | "phone";
  children: ReactNode;
  className?: string;
}

/**
 * Pure-CSS futuristic laptop or phone device frame with neon HUD corners, fixed aspect ratio
 * (zero CLS), and rAF-driven subtle 3D tilt on fine pointers (disabled under reduced motion / forced colors).
 */
export function DeviceFrame({ device, children, className }: DeviceFrameProps) {
  const reducedMotion = useReducedMotion();
  const isFinePointer = useSyncExternalStore(
    (cb) => subscribeMedia(FINE_POINTER_QUERY, cb),
    () => getMediaSnapshot(FINE_POINTER_QUERY),
    getServerSnapshot,
  );
  const isForcedColors = useSyncExternalStore(
    (cb) => subscribeMedia(FORCED_COLORS_QUERY, cb),
    () => getMediaSnapshot(FORCED_COLORS_QUERY),
    getServerSnapshot,
  );

  const allowTilt = isFinePointer && !reducedMotion && !isForcedColors;
  const tiltRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = tiltRef.current;
    if (!el || !allowTilt) return;

    let rafId = 0;
    let lastX = 0;
    let lastY = 0;

    const applyTilt = () => {
      rafId = 0;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const normX = ((lastX - rect.left) / rect.width - 0.5) * 2;
      const normY = ((lastY - rect.top) / rect.height - 0.5) * 2;
      const rotateY = Math.max(-MAX_TILT_DEG, Math.min(MAX_TILT_DEG, normX * MAX_TILT_DEG));
      const rotateX = Math.max(-MAX_TILT_DEG, Math.min(MAX_TILT_DEG, -normY * MAX_TILT_DEG));

      el.style.setProperty("--tilt-x", `${rotateX.toFixed(2)}deg`);
      el.style.setProperty("--tilt-y", `${rotateY.toFixed(2)}deg`);
    };

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType && event.pointerType !== "mouse") return;
      lastX = event.clientX;
      lastY = event.clientY;
      if (rafId === 0) {
        rafId = window.requestAnimationFrame(applyTilt);
      }
    };

    const resetTilt = () => {
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      el.style.removeProperty("--tilt-x");
      el.style.removeProperty("--tilt-y");
    };

    el.addEventListener("pointermove", onPointerMove, { passive: true });
    el.addEventListener("pointerleave", resetTilt);

    return () => {
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
      }
      el.removeEventListener("pointermove", onPointerMove);
      el.removeEventListener("pointerleave", resetTilt);
      el.style.removeProperty("--tilt-x");
      el.style.removeProperty("--tilt-y");
    };
  }, [allowTilt]);

  if (device === "phone") {
    return (
      <div className={cn("relative flex w-full justify-center", className)}>
        <div
          ref={tiltRef}
          className={cn(
            "device-frame-shell hud-corners relative mx-auto aspect-[9/19.5] w-[min(17.5rem,76vw)] rounded-[2.2rem] p-1 lg:w-[15.69rem]",
            allowTilt && "device-frame-tilt",
          )}
        >
          {/* Side hardware button hints */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-24 -left-1 h-8 w-1 rounded-l-full bg-[var(--border-strong)]"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-36 -left-1 h-12 w-1 rounded-l-full bg-[var(--border-strong)]"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-28 -right-1 h-14 w-1 rounded-r-full bg-[var(--border-strong)]"
          />

          <div className="device-frame-bezel relative flex h-full w-full flex-col overflow-hidden rounded-[2rem] border border-[var(--border-strong)] bg-[var(--surface-strong)] p-2.5 shadow-[var(--glow-md)] sm:p-3">
            {/* Top speaker/camera pill notch */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-4 left-1/2 z-20 flex h-3.5 w-16 -translate-x-1/2 items-center justify-end rounded-full border border-[var(--border)] bg-[var(--bg)] px-1.5"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--neon)]/60" />
            </div>

            <div className="relative h-full w-full overflow-hidden rounded-[1.45rem] border border-[var(--border)] bg-[var(--bg)]">
              {children}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={cn("relative w-full", className)}>
      <div
        ref={tiltRef}
        className={cn(
          "device-frame-shell hud-corners relative w-full rounded-2xl p-1",
          allowTilt && "device-frame-tilt",
        )}
      >
        {/* Laptop screen bezel */}
        <div className="device-frame-bezel relative overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--surface-strong)] p-2.5 pt-5 shadow-[var(--glow-md)] sm:p-3.5 sm:pt-6">
          {/* Top bezel camera dot */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-2.5 left-1/2 h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-[var(--neon)]/65 shadow-[var(--glow-sm)]"
          />

          <div className="relative aspect-[16/10] w-full overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--bg)]">
            {children}
          </div>
        </div>

        {/* Slim laptop base / hinge */}
        <div
          aria-hidden="true"
          className="device-frame-base relative mx-auto -mt-px flex h-3 w-[94%] items-start justify-center rounded-b-xl border-x border-b border-[var(--border-strong)] bg-[var(--surface-strong)] shadow-[var(--glow-sm)] sm:h-3.5"
        >
          <span className="h-1 w-14 rounded-b-full bg-[var(--border-strong)]" />
        </div>
      </div>
    </div>
  );
}
