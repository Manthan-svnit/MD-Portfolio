"use client";

import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { PreviewPlaceholder } from "@/components/projects/PreviewPlaceholder";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { cn } from "@/lib/utils";
import type { ProjectIconKey, ProjectImage } from "@/types";

export interface PreviewLightboxProps {
  open: boolean;
  images: ProjectImage[];
  currentIndex: number;
  projectTitle: string;
  shortTitle: string;
  icon: ProjectIconKey;
  onClose: () => void;
  onSelectIndex: (index: number) => void;
  returnFocusTo: RefObject<HTMLButtonElement | null>;
}

/**
 * Native modal `<dialog>` lightbox with backdrop close, Escape & arrow-key navigation,
 * scroll lock with scrollbar compensation, native-cursor top-layer support, and focus restoration.
 */
export function PreviewLightbox({
  open,
  images,
  currentIndex,
  projectTitle,
  shortTitle,
  icon,
  onClose,
  onSelectIndex,
  returnFocusTo,
}: PreviewLightboxProps) {
  const reducedMotion = useReducedMotion();
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const wasOpenRef = useRef(false);
  const [failedSrcs, setFailedSrcs] = useState<Record<string, boolean>>({});

  const total = images.length;
  const safeIndex = total > 0 ? Math.max(0, Math.min(currentIndex, total - 1)) : 0;
  const activeImage = images[safeIndex];
  const hasMultiple = total > 1;

  const goPrev = useCallback(() => {
    if (!hasMultiple) return;
    onSelectIndex((safeIndex - 1 + total) % total);
  }, [hasMultiple, onSelectIndex, safeIndex, total]);

  const goNext = useCallback(() => {
    if (!hasMultiple) return;
    onSelectIndex((safeIndex + 1) % total);
  }, [hasMultiple, onSelectIndex, safeIndex, total]);

  useEffect(() => {
    const dialog = dialogRef.current;
    const html = document.documentElement;

    if (!open || !dialog) {
      if (wasOpenRef.current) {
        wasOpenRef.current = false;
        returnFocusTo.current?.focus();
      }
      return;
    }

    wasOpenRef.current = true;
    const scrollbarWidth = window.innerWidth - html.clientWidth;
    if (scrollbarWidth > 0) {
      html.style.setProperty("--scrollbar-comp", `${scrollbarWidth}px`);
    }
    html.classList.add("lightbox-open");

    if (!dialog.open) {
      dialog.showModal();
    }

    return () => {
      html.classList.remove("lightbox-open");
      html.style.removeProperty("--scrollbar-comp");
      if (dialog.open) {
        dialog.close();
      }
    };
  }, [open, returnFocusTo]);

  useEffect(() => {
    if (!open) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (!hasMultiple) return;
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        goPrev();
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        goNext();
      } else if (event.key === "Home") {
        event.preventDefault();
        onSelectIndex(0);
      } else if (event.key === "End") {
        event.preventDefault();
        onSelectIndex(total - 1);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [goNext, goPrev, hasMultiple, onSelectIndex, open, total]);

  const markFailed = useCallback((src: string) => {
    setFailedSrcs((prev) => (prev[src] ? prev : { ...prev, [src]: true }));
  }, []);

  const handleImgRef = useCallback(
    (node: HTMLImageElement | null) => {
      if (node && node.complete && node.naturalWidth === 0 && activeImage) {
        markFailed(activeImage.src);
      }
    },
    [activeImage, markFailed],
  );

  const isFailed = activeImage ? Boolean(failedSrcs[activeImage.src]) : true;

  return (
    <dialog
      ref={dialogRef}
      data-native-cursor=""
      aria-label={`${shortTitle} preview lightbox`}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current) {
          onClose();
        }
      }}
      className={cn(
        "lightbox-dialog overflow-hidden",
        !reducedMotion && "transition-opacity duration-200",
      )}
    >
      {open && activeImage ? (
        <div className="flex flex-col">
          {/* Header bar */}
          <div className="flex items-center justify-between gap-4 border-b border-[var(--border)] px-4 py-2.5 sm:px-5">
            <p className="font-mono-tech text-xs tracking-wider text-[var(--text-muted)] sm:text-sm">
              {shortTitle}, image {safeIndex + 1} of {total}
            </p>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close preview"
              className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] transition-colors hover:border-[var(--neon)] hover:text-[var(--neon)]"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          {/* Image viewport up to 92vw x 86vh */}
          <div className="relative flex items-center justify-center bg-[var(--bg)]/80 p-2 sm:p-4">
            <div className="relative h-[min(78dvh,86vh)] w-[min(90vw,72rem)] max-w-[92vw]">
              {isFailed ? (
                <PreviewPlaceholder title={projectTitle} icon={icon} />
              ) : (
                <Image
                  ref={handleImgRef}
                  key={activeImage.src}
                  src={activeImage.src}
                  alt={activeImage.alt}
                  fill
                  sizes="92vw"
                  quality={80}
                  loading="lazy"
                  onError={() => markFailed(activeImage.src)}
                  className="object-contain"
                />
              )}
            </div>

            {hasMultiple ? (
              <>
                <button
                  type="button"
                  onClick={goPrev}
                  aria-label="Previous image"
                  className="glass-strong absolute top-1/2 left-3 inline-flex min-h-11 min-w-11 -translate-y-1/2 items-center justify-center rounded-full border border-[var(--border-strong)] text-[var(--neon)] shadow-[var(--glow-sm)] transition-colors hover:bg-[var(--neon-soft)]"
                >
                  <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={goNext}
                  aria-label="Next image"
                  className="glass-strong absolute top-1/2 right-3 inline-flex min-h-11 min-w-11 -translate-y-1/2 items-center justify-center rounded-full border border-[var(--border-strong)] text-[var(--neon)] shadow-[var(--glow-sm)] transition-colors hover:bg-[var(--neon-soft)]"
                >
                  <ChevronRight className="h-5 w-5" aria-hidden="true" />
                </button>
              </>
            ) : null}
          </div>
        </div>
      ) : null}
    </dialog>
  );
}
