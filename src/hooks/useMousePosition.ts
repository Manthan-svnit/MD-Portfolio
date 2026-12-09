"use client";

import { useEffect, useRef, type RefObject } from "react";

export interface MousePositionState {
  x: number;
  y: number;
  active: boolean;
  pointerType: string;
}

/**
 * Tracks pointer coordinates in a mutable ref without triggering React re-renders.
 * Sets `active` to false when the pointer leaves the document or the window blurs.
 */
export function useMousePosition(): RefObject<MousePositionState> {
  const positionRef = useRef<MousePositionState>({
    x: 0,
    y: 0,
    active: false,
    pointerType: "mouse",
  });

  useEffect(() => {
    function handlePointerMove(event: PointerEvent) {
      positionRef.current.x = event.clientX;
      positionRef.current.y = event.clientY;
      positionRef.current.pointerType = event.pointerType || "mouse";
      positionRef.current.active = true;
    }

    function handleDeactivate() {
      positionRef.current.active = false;
    }

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("blur", handleDeactivate);
    document.documentElement.addEventListener("pointerleave", handleDeactivate);

    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("blur", handleDeactivate);
      document.documentElement.removeEventListener("pointerleave", handleDeactivate);
    };
  }, []);

  return positionRef;
}
