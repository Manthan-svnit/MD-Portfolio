"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { useMousePosition } from "@/hooks/useMousePosition";
import { useReducedMotion } from "@/hooks/useReducedMotion";

const FINE_POINTER_QUERY = "(hover: hover) and (pointer: fine)";
const LERP_FACTOR = 0.18;
const IDLE_TIMEOUT_MS = 1000;
const INTERACTIVE_SELECTOR = 'a, button, [role="button"], summary, label, [data-cursor="hover"]';
const NATIVE_CURSOR_SELECTOR = "input, textarea, select, [data-native-cursor]";

function subscribeFinePointer(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const mq = window.matchMedia(FINE_POINTER_QUERY);
  mq.addEventListener("change", callback);
  return () => mq.removeEventListener("change", callback);
}

function getFinePointerSnapshot(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia(FINE_POINTER_QUERY).matches;
}

function getServerSnapshot(): boolean {
  return false;
}

/**
 * Custom neon cursor follower for fine-pointer desktop devices only.
 * Writes transforms directly to DOM refs with zero React re-renders and zero loop allocations.
 */
export function CustomCursor() {
  const isFinePointer = useSyncExternalStore(
    subscribeFinePointer,
    getFinePointerSnapshot,
    getServerSnapshot,
  );
  const reducedMotion = useReducedMotion();
  const enabled = isFinePointer && !reducedMotion;

  const mousePosRef = useMousePosition();
  const dotRef = useRef<HTMLDivElement | null>(null);
  const ringRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const html = document.documentElement;
    if (!enabled) {
      html.classList.remove("has-custom-cursor");
      return;
    }

    const dot = dotRef.current;
    const ring = ringRef.current;
    if (!dot || !ring) return;

    let rafId = 0;
    let hasMoved = false;
    let isNativeZone = false;
    let ringX = 0;
    let ringY = 0;
    let lastMoveTime = 0;

    const hideCursor = () => {
      dot.style.opacity = "0";
      ring.style.opacity = "0";
      html.classList.remove("has-custom-cursor");
      hasMoved = false;
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const tick = (now: number) => {
      const pos = mousePosRef.current;
      if (!pos.active || isNativeZone) {
        rafId = 0;
        return;
      }

      const tx = pos.x;
      const ty = pos.y;

      ringX += (tx - ringX) * LERP_FACTOR;
      ringY += (ty - ringY) * LERP_FACTOR;

      dot.style.transform = `translate3d(${tx - 4}px, ${ty - 4}px, 0)`;
      ring.style.transform = `translate3d(${ringX - 17}px, ${ringY - 17}px, 0)`;

      const dx = Math.abs(tx - ringX);
      const dy = Math.abs(ty - ringY);
      if (now - lastMoveTime > IDLE_TIMEOUT_MS && dx < 0.25 && dy < 0.25) {
        rafId = 0;
        return;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    const ensureLoop = () => {
      if (rafId === 0) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType && event.pointerType !== "mouse") {
        hideCursor();
        return;
      }

      const target = event.target instanceof Element ? event.target : null;
      isNativeZone = Boolean(target?.closest(NATIVE_CURSOR_SELECTOR));

      if (isNativeZone) {
        dot.style.opacity = "0";
        ring.style.opacity = "0";
        html.classList.remove("has-custom-cursor");
        return;
      }

      const isInteractive = Boolean(target?.closest(INTERACTIVE_SELECTOR));
      const hoverVal = isInteractive ? "true" : "false";
      dot.dataset.hover = hoverVal;
      ring.dataset.hover = hoverVal;

      if (!hasMoved) {
        hasMoved = true;
        ringX = event.clientX;
        ringY = event.clientY;
        dot.style.transform = `translate3d(${event.clientX - 4}px, ${event.clientY - 4}px, 0)`;
        ring.style.transform = `translate3d(${ringX - 17}px, ${ringY - 17}px, 0)`;
      }

      html.classList.add("has-custom-cursor");
      dot.style.opacity = "1";
      ring.style.opacity = "1";
      lastMoveTime = performance.now();
      ensureLoop();
    };

    const onPointerDown = () => {
      dot.dataset.pressed = "true";
      ring.dataset.pressed = "true";
    };

    const onPointerUp = () => {
      dot.dataset.pressed = "false";
      ring.dataset.pressed = "false";
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    window.addEventListener("pointerup", onPointerUp, { passive: true });
    window.addEventListener("blur", hideCursor);
    document.documentElement.addEventListener("pointerleave", hideCursor);

    return () => {
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
      }
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("blur", hideCursor);
      document.documentElement.removeEventListener("pointerleave", hideCursor);
      html.classList.remove("has-custom-cursor");
    };
  }, [enabled, mousePosRef]);

  if (!enabled) {
    return null;
  }

  return (
    <>
      <div
        ref={dotRef}
        aria-hidden="true"
        data-hover="false"
        data-pressed="false"
        style={{ opacity: 0 }}
        className="pointer-events-none fixed top-0 left-0 z-[var(--z-cursor)] h-2 w-2 rounded-full bg-[var(--neon)] shadow-[var(--glow-sm)] transition-[opacity,width,height,margin] duration-150 data-[hover=true]:mt-[2px] data-[hover=true]:ml-[2px] data-[hover=true]:h-1 data-[hover=true]:w-1 print:hidden"
      />
      <div
        ref={ringRef}
        aria-hidden="true"
        data-hover="false"
        data-pressed="false"
        style={{ opacity: 0 }}
        className="pointer-events-none fixed top-0 left-0 z-[var(--z-cursor)] h-[34px] w-[34px] rounded-full border-[1.5px] border-[var(--neon)] shadow-[var(--glow-sm)] transition-[opacity,width,height,margin,background-color] duration-150 data-[hover=true]:-mt-[10px] data-[hover=true]:-ml-[10px] data-[hover=true]:h-[54px] data-[hover=true]:w-[54px] data-[hover=true]:bg-[var(--neon-soft)] data-[pressed=true]:mt-[3px] data-[pressed=true]:ml-[3px] data-[pressed=true]:h-[28px] data-[pressed=true]:w-[28px] print:hidden"
      />
    </>
  );
}
