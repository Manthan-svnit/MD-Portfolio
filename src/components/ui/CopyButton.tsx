"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy } from "lucide-react";
import { cn } from "@/lib/utils";

export interface CopyButtonProps {
  text: string;
  label: string;
  announcement: string;
  className?: string;
}

/**
 * 44x44px clipboard copy button with Clipboard API + textarea execCommand fallback
 * and a visually hidden polite live-region announcement.
 */
export function CopyButton({ text, label, announcement, className }: CopyButtonProps) {
  const [status, setStatus] = useState<"idle" | "copied" | "fallback">("idle");
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const scheduleReset = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    timerRef.current = window.setTimeout(() => {
      setStatus("idle");
    }, 2000);
  };

  const handleCopy = async () => {
    let copied = false;

    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
        await navigator.clipboard.writeText(text);
        copied = true;
      }
    } catch {
      copied = false;
    }

    if (!copied) {
      try {
        const temp = document.createElement("textarea");
        temp.value = text;
        temp.setAttribute("readonly", "");
        temp.style.position = "fixed";
        temp.style.top = "-9999px";
        temp.style.left = "-9999px";
        temp.style.opacity = "0";
        document.body.appendChild(temp);
        temp.select();
        copied = document.execCommand("copy");
        document.body.removeChild(temp);
      } catch {
        copied = false;
      }
    }

    setStatus(copied ? "copied" : "fallback");
    scheduleReset();
  };

  return (
    <div className="relative inline-flex shrink-0 items-center">
      <button
        type="button"
        onClick={handleCopy}
        aria-label={label}
        className={cn(
          "glass glass-hover inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-[var(--text-muted)] transition-colors hover:text-[var(--neon)]",
          status === "copied" && "border-[var(--border-strong)] text-[var(--success)]",
          className,
        )}
      >
        {status === "copied" ? (
          <Check className="h-4 w-4" aria-hidden="true" />
        ) : (
          <Copy className="h-4 w-4" aria-hidden="true" />
        )}
      </button>

      {status === "fallback" ? (
        <span className="ml-2 text-xs whitespace-nowrap text-[var(--text-muted)]">
          Press Ctrl+C
        </span>
      ) : null}

      <span aria-live="polite" className="sr-only">
        {status === "copied" ? announcement : status === "fallback" ? "Press Ctrl+C" : ""}
      </span>
    </div>
  );
}
