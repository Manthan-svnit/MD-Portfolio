"use client";

import { useSyncExternalStore } from "react";

export type IntroState = "pending" | "playing" | "done";

let currentIntroState: IntroState = "pending";
const listeners = new Set<() => void>();

/**
 * Returns the current intro loader state ("pending" | "playing" | "done").
 */
export function getIntroState(): IntroState {
  return currentIntroState;
}

/**
 * Updates the intro loader state, syncs `document.documentElement.dataset.intro`,
 * and notifies all `subscribeIntro` listeners.
 */
export function setIntroState(next: IntroState): void {
  if (typeof document !== "undefined") {
    document.documentElement.dataset.intro = next;
  }
  if (currentIntroState === next) return;
  currentIntroState = next;
  for (const listener of listeners) {
    listener();
  }
}

/**
 * Subscribes a listener to intro state transitions.
 */
export function subscribeIntro(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getServerIntroSnapshot(): IntroState {
  return "pending";
}

/**
 * SSR-safe hook returning true once the intro loader has finished or been skipped.
 */
export function useIntroDone(): boolean {
  const state = useSyncExternalStore(subscribeIntro, getIntroState, getServerIntroSnapshot);
  return state === "done";
}
