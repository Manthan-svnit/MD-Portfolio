"use client";

import { memo, useEffect, useRef, useState, type CSSProperties } from "react";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { cn } from "@/lib/utils";
import type { ContactChannel, ContactFormStatus, ContactSceneConfig } from "@/types";
import { ChannelIcon } from "./ChannelIcon";
import { LocalTime } from "./LocalTime";

export interface OpenChannelSceneProps {
  channels: readonly ContactChannel[];
  sceneConfig: ContactSceneConfig;
  location: string;
  status: ContactFormStatus;
  strength: 0 | 1 | 2 | 3 | 4;
}

function getNodeAngles(count: number): number[] {
  if (count <= 1) return [0];
  if (count === 2) return [42, 222];
  if (count === 3) return [24, 150, 276];
  if (count === 4) return [20, 118, 205, 296];
  // 5 channels staggered in vertical Y as well as X so adjacent chips never touch at 1024px.
  return [15, 86, 152, 242, 304];
}

function getLabelPlacementClass(angleDeg: number): string {
  const rad = (angleDeg * Math.PI) / 180;
  const sin = Math.sin(rad);
  // Near horizontal equator: tuck badge cleanly beneath the node to clear center monogram.
  if (Math.abs(sin) > 0.92 && Math.abs(Math.cos(rad)) < 0.25) {
    return sin > 0
      ? "lg:top-[calc(100%+6px)] lg:right-0 lg:text-right"
      : "lg:top-[calc(100%+6px)] lg:left-0 lg:text-left";
  }
  // Flip inward based on half: right-half nodes place chips left; left-half nodes place chips right.
  if (sin >= 0) {
    return "lg:right-[calc(100%+8px)] lg:top-1/2 lg:-translate-y-1/2 lg:text-right";
  }
  return "lg:left-[calc(100%+8px)] lg:top-1/2 lg:-translate-y-1/2 lg:text-left";
}

/**
 * Pure-CSS Open Channel beacon with core monogram, three concentric rings, radar sweep,
 * expanding ripples, interactive channel nodes, fine-pointer parallax, and off-screen pause.
 */
export const OpenChannelScene = memo(function OpenChannelScene({
  channels,
  sceneConfig,
  location,
  status,
  strength,
}: OpenChannelSceneProps) {
  const reducedMotion = useReducedMotion();
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const visibleRef = useRef(true);
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    const el = wrapperRef.current;
    if (!el) return undefined;

    const updateState = (intersecting: boolean) => {
      const active = intersecting && document.visibilityState !== "hidden";
      visibleRef.current = active;
      setIsVisible(active);
    };

    let currentlyIntersecting = true;
    const observer = new IntersectionObserver(
      (entries) => {
        const latest = entries[entries.length - 1];
        currentlyIntersecting = latest?.isIntersecting ?? true;
        updateState(currentlyIntersecting);
      },
      { threshold: 0.05 },
    );
    observer.observe(el);

    const onVisibility = () => updateState(currentlyIntersecting);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  useEffect(() => {
    const el = wrapperRef.current;
    if (!el || reducedMotion) return undefined;

    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
    if (!finePointer.matches) return undefined;

    let rafId: number | null = null;
    let targetRx = 0;
    let targetRy = 0;

    const flush = () => {
      rafId = null;
      if (!wrapperRef.current) return;
      wrapperRef.current.style.setProperty("--rx", `${targetRx.toFixed(2)}deg`);
      wrapperRef.current.style.setProperty("--ry", `${targetRy.toFixed(2)}deg`);
    };

    const schedule = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(flush);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!visibleRef.current || e.pointerType !== "mouse") return;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const nx = Math.max(-1, Math.min(1, ((e.clientX - rect.left) / rect.width) * 2 - 1));
      const ny = Math.max(-1, Math.min(1, ((e.clientY - rect.top) / rect.height) * 2 - 1));
      targetRy = nx * 4;
      targetRx = -ny * 4;
      schedule();
    };

    const onPointerLeave = () => {
      targetRx = 0;
      targetRy = 0;
      schedule();
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("blur", onPointerLeave);
    document.addEventListener("mouseleave", onPointerLeave);

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("blur", onPointerLeave);
      document.removeEventListener("mouseleave", onPointerLeave);
      el.style.setProperty("--rx", "0deg");
      el.style.setProperty("--ry", "0deg");
    };
  }, [reducedMotion]);

  const angles = getNodeAngles(channels.length);

  return (
    <div
      ref={wrapperRef}
      data-status={status}
      data-strength={strength}
      data-visible={isVisible ? "true" : "false"}
      className="open-channel-scene relative flex w-full flex-col items-center lg:aspect-square lg:max-w-[480px]"
    >
      {/* Decorative beacon composition (100% hidden from screen readers) */}
      <div
        aria-hidden="true"
        className="open-channel-disc relative isolate flex aspect-square w-[clamp(220px,68vw,340px)] items-center justify-center lg:w-full"
      >
        {/* Outer subtle radial aura waking up with form completion strength 0..4 */}
        <div className="open-channel-aura pointer-events-none absolute inset-[8%] rounded-full" />

        {/* Corner brackets */}
        <div className="contact-scene-brackets pointer-events-none absolute inset-0" />

        {/* HUD Telemetry Labels */}
        <div className="font-mono-tech pointer-events-none absolute top-2 left-2.5 inline-flex items-center gap-1.5 text-[11px] tracking-[0.16em] text-[var(--neon)]/90 uppercase select-none">
          <span className="open-channel-status-dot h-1.5 w-1.5 rounded-full" />
          <span>{sceneConfig.statusLabel}</span>
        </div>

        <span className="font-mono-tech pointer-events-none absolute bottom-2 left-2.5 hidden text-[11px] tracking-[0.15em] text-[var(--text-muted)] uppercase select-none sm:inline-block">
          {sceneConfig.secondaryLabel}
        </span>

        <span className="font-mono-tech pointer-events-none absolute right-2.5 bottom-2 hidden text-[11px] tracking-[0.15em] text-[var(--text-muted)] uppercase select-none sm:inline-block">
          <LocalTime
            timezone={sceneConfig.timezone}
            timezoneLabel={sceneConfig.timezoneLabel}
            location={location}
            decorativeOnly
          />
        </span>

        {/* 3 Concentric Rings (94%, 70%, 46%) */}
        <div className="open-channel-ring-outer pointer-events-none absolute inset-[3%] rounded-full" />
        <div className="open-channel-ring-ticks pointer-events-none absolute inset-[3%] rounded-full" />
        <div className="open-channel-ring-mid pointer-events-none absolute inset-[15%] rounded-full" />
        <div className="open-channel-ring-inner pointer-events-none absolute inset-[27%] rounded-full" />

        {/* Radar Sweep (60 deg wedge inside outer ring) */}
        <div className="pointer-events-none absolute inset-[3%] overflow-hidden rounded-full">
          <div className="open-channel-radar h-full w-full rounded-full" />
        </div>

        {/* 3 Expanding Ripple Rings + 1 Success Burst Ring */}
        <div className="open-channel-ripple open-channel-ripple-1 pointer-events-none absolute inset-[3%] rounded-full" />
        <div className="open-channel-ripple open-channel-ripple-2 pointer-events-none absolute inset-[3%] rounded-full" />
        <div className="open-channel-ripple open-channel-ripple-3 pointer-events-none absolute inset-[3%] rounded-full" />
        {status === "success" ? (
          <div className="open-channel-success-burst pointer-events-none absolute inset-[3%] rounded-full" />
        ) : null}

        {/* Centre Core Sphere + MD Monogram */}
        <div className="open-channel-core relative flex h-[30%] w-[30%] items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--surface-strong)]">
          <span className="open-channel-md font-display text-glow text-[clamp(1.25rem,3vw,2.15rem)] font-bold tracking-widest text-[var(--text)] select-none">
            MD
          </span>
        </div>
      </div>

      {/* Real Accessible Channel Links: compact grid below <lg; orbital nodes on ring at lg+ */}
      <nav
        aria-label="Contact channels"
        className="mt-5 w-full lg:pointer-events-none lg:absolute lg:inset-0 lg:mt-0"
      >
        <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:block lg:h-full lg:w-full">
          {channels.map((ch, idx) => {
            const angle = angles[idx] ?? 0;
            const ariaLabel = ch.external
              ? `${ch.label}${ch.handle ? `: ${ch.handle}` : ""} (opens in a new tab)`
              : `${ch.label}${ch.handle ? `: ${ch.handle}` : ""}`;
            const labelPosClass = getLabelPlacementClass(angle);
            const itemStyle = {
              "--node-angle": `${angle}deg`,
              "--beam-angle": `${angle + 90}deg`,
            } as CSSProperties;

            return (
              <li
                key={ch.id}
                style={itemStyle}
                className="contact-channel-item lg:pointer-events-auto"
              >
                {/* Connecting beam toward core on lg+ */}
                <span aria-hidden="true" className="contact-channel-beam hidden lg:block" />

                <a
                  href={ch.href}
                  target={ch.external ? "_blank" : undefined}
                  rel={ch.external ? "noopener noreferrer" : undefined}
                  aria-label={ariaLabel}
                  className={cn(
                    "contact-channel-link group glass glass-hover relative flex min-h-11 w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-[var(--text)] transition-colors",
                    "lg:h-11 lg:w-11 lg:justify-center lg:rounded-full lg:p-0",
                  )}
                >
                  <ChannelIcon
                    icon={ch.icon}
                    size={18}
                    className="shrink-0 text-[var(--neon)] transition-transform duration-200 group-hover:scale-110"
                  />

                  <span
                    aria-hidden="true"
                    className={cn(
                      "min-w-0 flex-1 lg:pointer-events-none lg:absolute lg:flex-none lg:rounded-lg lg:border lg:border-[var(--border)] lg:bg-[var(--surface-strong)]/95 lg:px-2.5 lg:py-1 lg:backdrop-blur-md lg:transition-colors lg:group-hover:border-[var(--border-strong)] lg:group-focus-visible:border-[var(--neon)]",
                      labelPosClass,
                    )}
                  >
                    <span className="font-mono-tech block text-xs font-semibold tracking-wider text-[var(--text)] uppercase">
                      {ch.label}
                    </span>
                    {ch.handle ? (
                      <span className="font-mono-tech block max-w-[140px] truncate text-[11px] text-[var(--text-muted)] lg:max-w-[132px]">
                        {ch.handle}
                      </span>
                    ) : null}
                  </span>
                </a>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
});
