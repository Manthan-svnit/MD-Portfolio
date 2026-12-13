"use client";

import { useCallback, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight, Maximize2 } from "lucide-react";
import { PreviewLightbox } from "@/components/projects/PreviewLightbox";
import { PreviewPlaceholder } from "@/components/projects/PreviewPlaceholder";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { cn } from "@/lib/utils";
import type { ProjectIconKey, ProjectImage } from "@/types";

const SWIPE_THRESHOLD_PX = 40;

export interface PreviewCarouselProps {
  images: ProjectImage[];
  projectTitle: string;
  shortTitle: string;
  icon: ProjectIconKey;
  device: "laptop" | "phone";
}

/**
 * Accessible preview carousel with zero autoplay, lazy per-slide mounting (only active
 * slide on initial load, neighbours mounted on navigation), touch swipe, keyboard arrows,
 * failed-image placeholder fallback, and full-screen modal lightbox.
 */
export function PreviewCarousel({
  images,
  projectTitle,
  shortTitle,
  icon,
  device,
}: PreviewCarouselProps) {
  const reducedMotion = useReducedMotion();
  const total = images.length;

  const [activeIndex, setActiveIndex] = useState(0);
  const [hasInteracted, setHasInteracted] = useState(false);
  const [failedIndices, setFailedIndices] = useState<Record<number, boolean>>({});
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const viewLargerBtnRef = useRef<HTMLButtonElement | null>(null);
  const swipeStartRef = useRef<{ x: number; y: number; pointerId: number } | null>(null);

  const safeIndex = total > 0 ? Math.max(0, Math.min(activeIndex, total - 1)) : 0;
  const hasMultiple = total > 1;

  const selectIndex = useCallback(
    (nextIndex: number) => {
      if (total <= 0) return;
      const normalized = ((nextIndex % total) + total) % total;
      setHasInteracted(true);
      setActiveIndex(normalized);
    },
    [total],
  );

  const markSlideFailed = useCallback((idx: number) => {
    setFailedIndices((prev) => (prev[idx] ? prev : { ...prev, [idx]: true }));
  }, []);

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!hasMultiple) return;
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      selectIndex(safeIndex - 1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      selectIndex(safeIndex + 1);
    } else if (event.key === "Home") {
      event.preventDefault();
      selectIndex(0);
    } else if (event.key === "End") {
      event.preventDefault();
      selectIndex(total - 1);
    }
  };

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (!hasMultiple || event.pointerType === "mouse") return;
    if (event.target instanceof Element && event.target.closest("button")) return;
    swipeStartRef.current = {
      x: event.clientX,
      y: event.clientY,
      pointerId: event.pointerId,
    };
  };

  const handlePointerUp = (event: PointerEvent<HTMLDivElement>) => {
    const start = swipeStartRef.current;
    swipeStartRef.current = null;
    if (!start || start.pointerId !== event.pointerId) return;

    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (Math.abs(dx) >= SWIPE_THRESHOLD_PX && Math.abs(dx) > Math.abs(dy)) {
      selectIndex(dx < 0 ? safeIndex + 1 : safeIndex - 1);
    }
  };

  const handlePointerCancel = () => {
    swipeStartRef.current = null;
  };

  if (total === 0) {
    return <PreviewPlaceholder title={projectTitle} icon={icon} />;
  }

  // Mount only the active slide on first load so off-screen slides aren't fetched eagerly;
  // once the user navigates, keep immediate neighbours mounted for smooth cross-fade.
  const mountedIndices = new Set<number>([safeIndex]);
  if (hasInteracted && hasMultiple) {
    mountedIndices.add((safeIndex - 1 + total) % total);
    mountedIndices.add((safeIndex + 1) % total);
  }

  const activeFailed = Boolean(failedIndices[safeIndex]);

  return (
    <>
      <div
        role="group"
        aria-roledescription="carousel"
        aria-label={`${shortTitle} previews`}
        tabIndex={hasMultiple ? 0 : undefined}
        onKeyDown={handleKeyDown}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
        className="relative h-full w-full touch-pan-y select-none"
      >
        <div aria-live="polite" className="sr-only">
          Preview {safeIndex + 1} of {total}
        </div>

        {/* Slides */}
        {images.map((image, idx) => {
          if (!mountedIndices.has(idx)) return null;
          const isCurrent = idx === safeIndex;
          const isFailed = Boolean(failedIndices[idx]);

          return (
            <div
              key={image.src}
              role="group"
              aria-roledescription="slide"
              aria-label={`${idx + 1} of ${total}`}
              aria-hidden={!isCurrent}
              inert={!isCurrent ? true : undefined}
              className={cn(
                "absolute inset-0",
                !reducedMotion && "transition-opacity duration-300 ease-out",
                isCurrent ? "z-10 opacity-100" : "pointer-events-none z-0 opacity-0",
              )}
            >
              {isFailed ? (
                <PreviewPlaceholder title={projectTitle} icon={icon} />
              ) : (
                <Image
                  ref={(node) => {
                    if (node && node.complete && node.naturalWidth === 0) {
                      markSlideFailed(idx);
                    }
                  }}
                  src={image.src}
                  alt={image.alt}
                  fill
                  sizes="(min-width: 1024px) 55vw, 92vw"
                  quality={80}
                  loading="lazy"
                  onError={() => markSlideFailed(idx)}
                  className={cn("object-cover object-top", device === "phone" && "object-top")}
                />
              )}
            </div>
          );
        })}

        {/* View larger lightbox trigger */}
        {!activeFailed ? (
          <button
            ref={viewLargerBtnRef}
            type="button"
            onClick={() => setLightboxOpen(true)}
            aria-label={`View ${shortTitle} preview full screen`}
            className="glass-strong absolute top-2.5 right-2.5 z-20 inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-[var(--border-strong)] text-[var(--neon)] shadow-[var(--glow-sm)] transition-colors hover:bg-[var(--neon-soft)]"
          >
            <Maximize2 className="h-4 w-4" aria-hidden="true" />
          </button>
        ) : null}

        {/* Prev / Next + Dot indicators only when 2..6 images exist */}
        {hasMultiple ? (
          <>
            <button
              type="button"
              onClick={() => selectIndex(safeIndex - 1)}
              aria-label="Previous preview"
              className="glass-strong absolute top-1/2 left-2.5 z-20 inline-flex min-h-11 min-w-11 -translate-y-1/2 items-center justify-center rounded-full border border-[var(--border-strong)] text-[var(--neon)] shadow-[var(--glow-sm)] transition-colors hover:bg-[var(--neon-soft)]"
            >
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => selectIndex(safeIndex + 1)}
              aria-label="Next preview"
              className="glass-strong absolute top-1/2 right-2.5 z-20 inline-flex min-h-11 min-w-11 -translate-y-1/2 items-center justify-center rounded-full border border-[var(--border-strong)] text-[var(--neon)] shadow-[var(--glow-sm)] transition-colors hover:bg-[var(--neon-soft)]"
            >
              <ChevronRight className="h-5 w-5" aria-hidden="true" />
            </button>

            <div className="glass-strong absolute bottom-2.5 left-1/2 z-20 flex -translate-x-1/2 items-center rounded-full border border-[var(--border)] px-1.5">
              {images.map((image, idx) => {
                const isActive = idx === safeIndex;
                return (
                  <button
                    key={image.src}
                    type="button"
                    onClick={() => selectIndex(idx)}
                    aria-label={`Show preview ${idx + 1} of ${total}`}
                    aria-current={isActive ? "true" : undefined}
                    className="carousel-dot-btn inline-flex min-h-11 min-w-11 items-center justify-center"
                  >
                    <span
                      aria-hidden="true"
                      data-active={isActive ? "true" : "false"}
                      className={cn(
                        "carousel-dot-pill h-2 rounded-full transition-all duration-200",
                        isActive
                          ? "w-6 bg-[var(--neon)] shadow-[var(--glow-sm)]"
                          : "w-2 bg-[var(--text-muted)]/55 hover:bg-[var(--neon)]/75",
                      )}
                    />
                  </button>
                );
              })}
            </div>
          </>
        ) : null}
      </div>

      <PreviewLightbox
        open={lightboxOpen}
        images={images}
        currentIndex={safeIndex}
        projectTitle={projectTitle}
        shortTitle={shortTitle}
        icon={icon}
        onClose={() => setLightboxOpen(false)}
        onSelectIndex={selectIndex}
        returnFocusTo={viewLargerBtnRef}
      />
    </>
  );
}
