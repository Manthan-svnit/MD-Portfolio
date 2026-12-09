"use client";

import type { ReactNode } from "react";
import { MotionConfig } from "framer-motion";

export interface MotionProviderProps {
  nonce?: string;
  children: ReactNode;
}

/**
 * Provides the per-request CSP nonce to Framer Motion so dynamically created
 * projection/measurement style elements carry the valid nonce.
 */
export function MotionProvider({ nonce, children }: MotionProviderProps) {
  return <MotionConfig nonce={nonce}>{children}</MotionConfig>;
}
