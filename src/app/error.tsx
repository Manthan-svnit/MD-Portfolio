"use client";

import { AlertTriangle, Home, RotateCcw } from "lucide-react";
import { GlassCard } from "@/components/ui/GlassCard";
import { NeonButton } from "@/components/ui/NeonButton";

export interface ErrorPageProps {
  error: Error & { digest?: string };
  reset: () => void;
}

/**
 * Route-level error boundary with a themed generic fallback and recovery actions.
 * Never exposes error messages or stack traces to the user interface.
 */
export default function Error({ error, reset }: ErrorPageProps) {
  const showDevDigest =
    process.env.NODE_ENV === "development" &&
    typeof error?.digest === "string" &&
    error.digest.length > 0;

  return (
    <section className="flex min-h-[calc(100dvh-var(--nav-height))] items-center justify-center px-4 py-16">
      <GlassCard padding="lg" className="w-full max-w-md text-center">
        <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--neon-soft)] text-[var(--neon)] shadow-[var(--glow-sm)]">
          <AlertTriangle className="h-7 w-7" aria-hidden="true" />
        </div>

        <h1 className="font-display text-2xl font-bold text-[var(--text)]">Something went wrong</h1>
        <p className="mt-3 text-sm leading-relaxed text-[var(--text-muted)]">
          An unexpected error occurred while rendering this view. Please try again or return to the
          home page.
        </p>

        {showDevDigest ? (
          <p className="mt-3 font-mono text-xs text-[var(--text-muted)]">
            Dev reference: {error.digest}
          </p>
        ) : null}

        <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <NeonButton
            variant="primary"
            size="md"
            icon={<RotateCcw className="h-4 w-4" />}
            onClick={() => reset()}
            className="w-full sm:w-auto"
          >
            Try again
          </NeonButton>
          <NeonButton
            href="/"
            variant="outline"
            size="md"
            icon={<Home className="h-4 w-4" />}
            className="w-full sm:w-auto"
          >
            Back to home
          </NeonButton>
        </div>
      </GlassCard>
    </section>
  );
}
