"use client";

import type { ReactNode } from "react";
import { AlertTriangle, CheckCircle2, Clock, Loader2, Radio, Terminal } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ContactFormStatus } from "@/types";

export interface TransmitConsoleProps {
  status: ContactFormStatus;
  strength: 0 | 1 | 2 | 3 | 4;
  children: ReactNode;
}

interface ConsoleStatusConfig {
  label: string;
  pillClass: string;
}

function getConsoleStatus(
  status: ContactFormStatus,
  strength: 0 | 1 | 2 | 3 | 4,
): ConsoleStatusConfig {
  switch (status) {
    case "verifying":
    case "submitting":
      return {
        label: "TRANSMITTING…",
        pillClass: "border-[var(--neon)]/55 bg-[var(--neon-soft)] text-[var(--neon)]",
      };
    case "success":
      return {
        label: "DELIVERED",
        pillClass: "border-[var(--success)]/45 bg-[var(--success-soft)] text-[var(--success)]",
      };
    case "error":
      return {
        label: "TRANSMISSION FAILED",
        pillClass: "border-[var(--danger)]/45 bg-[var(--danger-soft)] text-[var(--danger)]",
      };
    case "rate_limited":
      return {
        label: "COOLING DOWN",
        pillClass: "border-[var(--danger)]/45 bg-[var(--danger-soft)] text-[var(--danger)]",
      };
    case "idle":
      if (strength === 4) {
        return {
          label: "READY TO TRANSMIT",
          pillClass: "border-[var(--success)]/45 bg-[var(--success-soft)] text-[var(--success)]",
        };
      }
      return {
        label: "AWAITING INPUT",
        pillClass: "border-[var(--border-strong)] bg-[var(--surface)] text-[var(--text-muted)]",
      };
  }
}

function renderStatusIcon(status: ContactFormStatus, strength: 0 | 1 | 2 | 3 | 4) {
  switch (status) {
    case "verifying":
    case "submitting":
      return <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" aria-hidden="true" />;
    case "success":
      return <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
    case "error":
      return <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
    case "rate_limited":
      return <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
    case "idle":
      return strength === 4 ? (
        <Radio className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      ) : (
        <Terminal className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      );
  }
}

/**
 * Terminal-style frame wrapping ContactForm with status pill and 4-segment link strength meter.
 */
export function TransmitConsole({ status, strength, children }: TransmitConsoleProps) {
  const statusConfig = getConsoleStatus(status, strength);
  const displayedStrength = status === "success" ? 4 : strength;

  return (
    <div className="glass hud-corners overflow-hidden rounded-[var(--radius-card)]">
      {/* Terminal Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--surface-strong)] px-3 py-3 sm:px-4">
        <div className="flex min-w-0 items-center gap-2 sm:gap-2.5">
          <span aria-hidden="true" className="flex shrink-0 items-center gap-1 sm:gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[var(--danger)]/80 sm:h-2.5 sm:w-2.5" />
            <span className="h-2 w-2 rounded-full bg-[var(--neon)]/80 sm:h-2.5 sm:w-2.5" />
            <span className="h-2 w-2 rounded-full bg-[var(--success)]/80 sm:h-2.5 sm:w-2.5" />
          </span>
          <span className="font-mono-tech truncate text-xs font-semibold tracking-wider text-[var(--text)] uppercase">
            TRANSMIT_MESSAGE.EXE
          </span>
        </div>

        {/* Visual status pill kept aria-hidden to avoid duplicating form live-region announcements */}
        <span
          aria-hidden="true"
          className={cn(
            "contact-status-pill font-mono-tech inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium tracking-wider uppercase",
            statusConfig.pillClass,
          )}
        >
          {renderStatusIcon(status, strength)}
          <span>{statusConfig.label}</span>
        </span>
      </div>

      {/* Link Strength Meter */}
      <div className="border-b border-[var(--border)]/70 bg-[var(--surface-strong)]/40 px-4 py-2 sm:px-6">
        <div className="flex items-center justify-between gap-2">
          <span
            aria-hidden="true"
            className="font-mono-tech text-[11px] tracking-wider text-[var(--text-muted)] uppercase"
          >
            LINK_STRENGTH
          </span>
          <span
            aria-hidden="true"
            className="font-mono-tech text-[11px] text-[var(--neon)] tabular-nums"
          >
            {displayedStrength} / 4
          </span>
        </div>

        <span className="sr-only">Form completion: {displayedStrength} of 4 steps</span>

        <div aria-hidden="true" className="mt-1.5 grid grid-cols-4 gap-1.5">
          {[1, 2, 3, 4].map((segment) => {
            const filled = displayedStrength >= segment;
            return (
              <div
                key={segment}
                className="h-1.5 overflow-hidden rounded-full bg-[var(--border)]/50"
              >
                <div
                  className={cn(
                    "contact-strength-fill h-full w-full rounded-full transition-transform duration-250 ease-out",
                    displayedStrength === 4 ? "bg-[var(--success)]" : "bg-[var(--neon)]",
                  )}
                  style={{ transform: filled ? "scaleX(1)" : "scaleX(0)" }}
                />
              </div>
            );
          })}
        </div>
      </div>

      {/* Form Body */}
      <div className="p-4 sm:p-6 md:p-7">
        <h3 id="contact-form-heading" className="sr-only">
          Contact form
        </h3>
        {children}
      </div>
    </div>
  );
}
