"use client";

import "./globals.css";
import { AlertTriangle, Home, RotateCcw } from "lucide-react";
import { NeonButton } from "@/components/ui/NeonButton";

export interface GlobalErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

/**
 * Root-level fallback document rendered when the root layout itself fails.
 * Provides its own html and body shell without exposing error details.
 */
export default function GlobalError({ error, reset }: GlobalErrorProps) {
  const showDevDigest =
    process.env.NODE_ENV === "development" &&
    typeof error?.digest === "string" &&
    error.digest.length > 0;

  return (
    <html lang="en">
      <body className="flex min-h-dvh items-center justify-center bg-[var(--bg)] px-4 py-16 font-sans text-[var(--text)] antialiased">
        <title>Something went wrong | Manthan Dhangar</title>
        <div className="glass hud-corners w-full max-w-md p-8 text-center">
          <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--neon-soft)] text-[var(--neon)] shadow-[var(--glow-sm)]">
            <AlertTriangle className="h-7 w-7" aria-hidden="true" />
          </div>

          <h1 className="text-2xl font-bold tracking-wide text-[var(--text)]">
            Something went wrong
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[var(--text-muted)]">
            An unexpected application error occurred. Please try again or return home.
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
        </div>
      </body>
    </html>
  );
}
