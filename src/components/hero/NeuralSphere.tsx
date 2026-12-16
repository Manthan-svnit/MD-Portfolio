"use client";

import { useEffect, useRef } from "react";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { parseCssColor } from "@/lib/color";

export interface NeuralSphereProps {
  ready: boolean;
  initials: string;
}

const PULSE_COUNT = 7;
const MAX_POINTER_LINKS = 8;
const POINTER_LINK_RADIUS_PX = 90;
const AUTO_YAW_RAD_PER_SEC = 0.12;
const MAX_DT_SEC = 0.05;
const POINTER_FADE_IN_SEC = 0.15;
const POINTER_FADE_OUT_SEC = 0.6;
const ADAPTIVE_WINDOW = 60;
const ADAPTIVE_BUDGET_MS = 24;
const MAX_ADAPTIVE_STEPS = 2;

interface SphereGeometry {
  n: number;
  baseX: Float32Array;
  baseY: Float32Array;
  baseZ: Float32Array;
  rotX: Float32Array;
  rotY: Float32Array;
  rotZ: Float32Array;
  projX: Float32Array;
  projY: Float32Array;
  projDepth: Float32Array;
  edgesA: Uint16Array;
  edgesB: Uint16Array;
  edgeCount: number;
  adjOffsets: Uint16Array;
  adjEdges: Uint16Array;
  pulseEdge: Uint16Array;
  pulseDir: Uint8Array;
  pulseT: Float32Array;
  pulseSpeed: Float32Array;
  nearNodes: Uint16Array;
  nearDistSq: Float32Array;
}

function createSphereGeometry(nodeCount: number): SphereGeometry {
  const baseX = new Float32Array(nodeCount);
  const baseY = new Float32Array(nodeCount);
  const baseZ = new Float32Array(nodeCount);
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));

  for (let i = 0; i < nodeCount; i += 1) {
    const y = 1 - (i / Math.max(1, nodeCount - 1)) * 2;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = goldenAngle * i;
    baseX[i] = Math.cos(theta) * r;
    baseY[i] = y;
    baseZ[i] = Math.sin(theta) * r;
  }

  // Deduplicated 3-nearest-neighbour edges computed once at initialisation.
  const pairSet = new Set<number>();
  const rawA: number[] = [];
  const rawB: number[] = [];

  for (let i = 0; i < nodeCount; i += 1) {
    let b1 = -1;
    let b2 = -1;
    let b3 = -1;
    let d1 = Infinity;
    let d2 = Infinity;
    let d3 = Infinity;

    const ix = baseX[i];
    const iy = baseY[i];
    const iz = baseZ[i];

    for (let j = 0; j < nodeCount; j += 1) {
      if (i === j) continue;
      const dx = baseX[j] - ix;
      const dy = baseY[j] - iy;
      const dz = baseZ[j] - iz;
      const dSq = dx * dx + dy * dy + dz * dz;
      if (dSq < d1) {
        d3 = d2;
        b3 = b2;
        d2 = d1;
        b2 = b1;
        d1 = dSq;
        b1 = j;
      } else if (dSq < d2) {
        d3 = d2;
        b3 = b2;
        d2 = dSq;
        b2 = j;
      } else if (dSq < d3) {
        d3 = dSq;
        b3 = j;
      }
    }

    const candidates = [b1, b2, b3];
    for (let k = 0; k < 3; k += 1) {
      const nb = candidates[k];
      if (nb < 0) continue;
      const u = i < nb ? i : nb;
      const v = i < nb ? nb : i;
      const key = u * nodeCount + v;
      if (!pairSet.has(key)) {
        pairSet.add(key);
        rawA.push(u);
        rawB.push(v);
      }
    }
  }

  const edgeCount = rawA.length;
  const edgesA = new Uint16Array(edgeCount);
  const edgesB = new Uint16Array(edgeCount);
  const deg = new Uint16Array(nodeCount);

  for (let e = 0; e < edgeCount; e += 1) {
    edgesA[e] = rawA[e];
    edgesB[e] = rawB[e];
    deg[rawA[e]] += 1;
    deg[rawB[e]] += 1;
  }

  const adjOffsets = new Uint16Array(nodeCount + 1);
  for (let i = 0; i < nodeCount; i += 1) {
    adjOffsets[i + 1] = adjOffsets[i] + deg[i];
  }

  const adjEdges = new Uint16Array(edgeCount * 2);
  const writeCursor = new Uint16Array(nodeCount);
  for (let e = 0; e < edgeCount; e += 1) {
    const a = edgesA[e];
    const b = edgesB[e];
    adjEdges[adjOffsets[a] + writeCursor[a]] = e;
    writeCursor[a] += 1;
    adjEdges[adjOffsets[b] + writeCursor[b]] = e;
    writeCursor[b] += 1;
  }

  const pulseEdge = new Uint16Array(PULSE_COUNT);
  const pulseDir = new Uint8Array(PULSE_COUNT);
  const pulseT = new Float32Array(PULSE_COUNT);
  const pulseSpeed = new Float32Array(PULSE_COUNT);

  for (let p = 0; p < PULSE_COUNT; p += 1) {
    pulseEdge[p] = edgeCount > 0 ? Math.floor((p / PULSE_COUNT) * edgeCount) : 0;
    pulseDir[p] = p % 2;
    pulseT[p] = (p * 0.17) % 1;
    pulseSpeed[p] = 0.55 + (p % 4) * 0.12;
  }

  return {
    n: nodeCount,
    baseX,
    baseY,
    baseZ,
    rotX: new Float32Array(nodeCount),
    rotY: new Float32Array(nodeCount),
    rotZ: new Float32Array(nodeCount),
    projX: new Float32Array(nodeCount),
    projY: new Float32Array(nodeCount),
    projDepth: new Float32Array(nodeCount),
    edgesA,
    edgesB,
    edgeCount,
    adjOffsets,
    adjEdges,
    pulseEdge,
    pulseDir,
    pulseT,
    pulseSpeed,
    nearNodes: new Uint16Array(MAX_POINTER_LINKS),
    nearDistSq: new Float32Array(MAX_POINTER_LINKS),
  };
}

function createGlowSprite(r: number, g: number, b: number, tr: number, tg: number, tb: number) {
  const sprite = document.createElement("canvas");
  sprite.width = 48;
  sprite.height = 48;
  const sCtx = sprite.getContext("2d");
  if (!sCtx) return null;

  const grad = sCtx.createRadialGradient(24, 24, 1, 24, 24, 24);
  grad.addColorStop(0, `rgba(${tr}, ${tg}, ${tb}, 1)`);
  grad.addColorStop(0.28, `rgba(${r}, ${g}, ${b}, 0.85)`);
  grad.addColorStop(0.6, `rgba(${r}, ${g}, ${b}, 0.22)`);
  grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
  sCtx.fillStyle = grad;
  sCtx.fillRect(0, 0, 48, 48);
  return sprite;
}

/**
 * Interactive Fibonacci neural-mesh sphere canvas with precomputed edges,
 * pre-allocated signal pulses, fine-pointer tilt/proximity links, visibility pausing,
 * adaptive quality, and reduced-motion static rendering.
 */
export function NeuralSphere({ ready, initials }: NeuralSphereProps) {
  const reducedMotion = useReducedMotion();
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!ready) return;

    const wrapper = wrapperRef.current;
    const canvas = canvasRef.current;
    if (!wrapper || !canvas) return;

    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    let disposed = false;
    let idleHandle: number | null = null;
    let fallbackTimer: number | null = null;
    let resizeTimer: number | null = null;
    let rafId: number | null = null;
    let isVisible = true;
    let isPageVisible = document.visibilityState !== "hidden";

    const styles = getComputedStyle(document.documentElement);
    const neonRgb = parseCssColor(styles.getPropertyValue("--neon"));
    const deepRgb = parseCssColor(styles.getPropertyValue("--neon-deep"));
    const textRgb = parseCssColor(styles.getPropertyValue("--text"));

    const neonColor = `rgb(${neonRgb.r}, ${neonRgb.g}, ${neonRgb.b})`;
    const deepColor = `rgb(${deepRgb.r}, ${deepRgb.g}, ${deepRgb.b})`;
    const textColor = `rgb(${textRgb.r}, ${textRgb.g}, ${textRgb.b})`;
    const glowSprite = createGlowSprite(
      neonRgb.r,
      neonRgb.g,
      neonRgb.b,
      textRgb.r,
      textRgb.g,
      textRgb.b,
    );

    const finePointer = window.matchMedia("(pointer: fine)").matches;

    let width = 0;
    let height = 0;
    let baseDprCap = 2;
    let activeDprCap = 2;
    let adaptiveSteps = 0;
    let pulsesEnabled = !reducedMotion;
    let geom: SphereGeometry | null = null;

    // Animation & pointer refs stored in closure to avoid per-frame allocations
    let autoYaw = 0.35;
    let mouseTargetYaw = 0;
    let mouseTargetTilt = 0.22;
    let currentMouseYaw = 0;
    let currentMouseTilt = 0.22;
    let pointerClientX = -9999;
    let pointerClientY = -9999;
    let pointerOverCanvas = false;
    let pointerFade = 0;

    // Rolling frame-time stats for adaptive quality & dev logging
    let prevTime = 0;
    let windowSumMs = 0;
    let windowCount = 0;
    let devSumWorkMs = 0;
    let devFrames = 0;
    let lastDevLogTime = 0;

    const rebuildSizing = () => {
      if (disposed) return;
      const rect = wrapper.getBoundingClientRect();
      const w = Math.max(120, Math.round(rect.width));
      const h = Math.max(120, Math.round(rect.height));
      const isNarrow = window.innerWidth < 768;
      baseDprCap = isNarrow ? 1.5 : 2;
      activeDprCap = Math.min(baseDprCap, activeDprCap);
      const dpr = Math.min(window.devicePixelRatio || 1, activeDprCap);

      width = w;
      height = h;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const targetNodes = isNarrow ? 56 : 96;
      if (!geom || geom.n !== targetNodes) {
        geom = createSphereGeometry(targetNodes);
      }
    };

    const drawFrame = (dtSec: number) => {
      if (!geom || width === 0 || height === 0) return;

      if (!reducedMotion) {
        autoYaw += AUTO_YAW_RAD_PER_SEC * dtSec;
        const ease = 1 - Math.exp(-3.7 * dtSec);
        currentMouseYaw += (mouseTargetYaw - currentMouseYaw) * ease;
        currentMouseTilt += (mouseTargetTilt - currentMouseTilt) * ease;

        if (pointerOverCanvas && finePointer) {
          pointerFade = Math.min(1, pointerFade + dtSec / POINTER_FADE_IN_SEC);
        } else {
          pointerFade = Math.max(0, pointerFade - dtSec / POINTER_FADE_OUT_SEC);
        }
      }

      const yaw = autoYaw + (reducedMotion ? 0 : currentMouseYaw);
      const tilt = reducedMotion ? 0.22 : currentMouseTilt;
      const cosY = Math.cos(yaw);
      const sinY = Math.sin(yaw);
      const cosX = Math.cos(tilt);
      const sinX = Math.sin(tilt);

      const cx = width * 0.5;
      const cy = height * 0.5;
      const sphereRadius = Math.min(width, height) * 0.42;
      const fov = 3.2;

      const {
        n,
        baseX,
        baseY,
        baseZ,
        rotX,
        rotY,
        rotZ,
        projX,
        projY,
        projDepth,
        edgesA,
        edgesB,
        edgeCount,
        adjOffsets,
        adjEdges,
        pulseEdge,
        pulseDir,
        pulseT,
        pulseSpeed,
        nearNodes,
        nearDistSq,
      } = geom;

      for (let i = 0; i < n; i += 1) {
        const bx = baseX[i];
        const by = baseY[i];
        const bz = baseZ[i];

        // Yaw around Y axis
        const x1 = bx * cosY - bz * sinY;
        const z1 = bx * sinY + bz * cosY;
        // Tilt around X axis
        const y2 = by * cosX - z1 * sinX;
        const z2 = by * sinX + z1 * cosX;

        rotX[i] = x1;
        rotY[i] = y2;
        rotZ[i] = z2;

        const scale = fov / (fov - z2);
        projX[i] = cx + x1 * sphereRadius * scale * 0.86;
        projY[i] = cy + y2 * sphereRadius * scale * 0.86;
        projDepth[i] = (z2 + 1) * 0.5; // 0 (back) .. 1 (front)
      }

      ctx.clearRect(0, 0, width, height);

      // Draw edges batched into 3 depth alpha buckets (only 3 stroke calls)
      ctx.lineWidth = 1;
      for (let bucket = 0; bucket < 3; bucket += 1) {
        ctx.beginPath();
        ctx.strokeStyle = bucket === 0 ? deepColor : neonColor;
        ctx.globalAlpha = bucket === 0 ? 0.14 : bucket === 1 ? 0.28 : 0.48;

        for (let e = 0; e < edgeCount; e += 1) {
          const a = edgesA[e];
          const b = edgesB[e];
          const avgD = (projDepth[a] + projDepth[b]) * 0.5;
          const eb = avgD < 0.34 ? 0 : avgD < 0.67 ? 1 : 2;
          if (eb === bucket) {
            ctx.moveTo(projX[a], projY[a]);
            ctx.lineTo(projX[b], projY[b]);
          }
        }
        ctx.stroke();
      }

      // Pointer proximity links & highlighted nodes (fine pointers only)
      let nearCount = 0;
      let localPtrX = 0;
      let localPtrY = 0;

      if (!reducedMotion && finePointer && pointerFade > 0.01) {
        const rect = canvas.getBoundingClientRect();
        localPtrX = pointerClientX - rect.left;
        localPtrY = pointerClientY - rect.top;
        const rSqMax = POINTER_LINK_RADIUS_PX * POINTER_LINK_RADIUS_PX;

        for (let i = 0; i < n; i += 1) {
          if (projDepth[i] < 0.25) continue;
          const dx = projX[i] - localPtrX;
          const dy = projY[i] - localPtrY;
          const dSq = dx * dx + dy * dy;
          if (dSq > rSqMax) continue;

          if (nearCount < MAX_POINTER_LINKS) {
            nearNodes[nearCount] = i;
            nearDistSq[nearCount] = dSq;
            nearCount += 1;
          } else {
            let worstIdx = 0;
            let worstDist = nearDistSq[0];
            for (let k = 1; k < MAX_POINTER_LINKS; k += 1) {
              if (nearDistSq[k] > worstDist) {
                worstDist = nearDistSq[k];
                worstIdx = k;
              }
            }
            if (dSq < worstDist) {
              nearNodes[worstIdx] = i;
              nearDistSq[worstIdx] = dSq;
            }
          }
        }

        if (nearCount > 0) {
          ctx.lineWidth = 1.1;
          ctx.strokeStyle = neonColor;
          for (let k = 0; k < nearCount; k += 1) {
            const idx = nearNodes[k];
            const ratio = 1 - Math.sqrt(nearDistSq[k]) / POINTER_LINK_RADIUS_PX;
            ctx.globalAlpha = Math.max(0.05, Math.min(0.75, ratio * 0.72 * pointerFade));
            ctx.beginPath();
            ctx.moveTo(localPtrX, localPtrY);
            ctx.lineTo(projX[idx], projY[idx]);
            ctx.stroke();
          }
        }
      }

      // Draw nodes with depth-based radius & alpha
      for (let i = 0; i < n; i += 1) {
        const d = projDepth[i];
        const px = projX[i];
        const py = projY[i];

        if (d < 0.35) {
          ctx.fillStyle = deepColor;
          ctx.globalAlpha = 0.22 + d * 0.45;
          ctx.fillRect(px - 1, py - 1, 2, 2);
        } else {
          const radius = 1.3 + d * 1.45;
          ctx.fillStyle = d > 0.78 ? textColor : neonColor;
          ctx.globalAlpha = 0.35 + d * 0.6;
          ctx.beginPath();
          ctx.arc(px, py, radius, 0, Math.PI * 2);
          ctx.fill();

          if (glowSprite && d > 0.8) {
            ctx.globalAlpha = (d - 0.72) * 1.1;
            ctx.drawImage(glowSprite, px - 8, py - 8, 16, 16);
          }
        }
      }

      // Brighten nodes linked to pointer
      if (glowSprite && nearCount > 0) {
        for (let k = 0; k < nearCount; k += 1) {
          const idx = nearNodes[k];
          ctx.globalAlpha = 0.85 * pointerFade;
          ctx.drawImage(glowSprite, projX[idx] - 11, projY[idx] - 11, 22, 22);
        }
      }

      // Advance & draw signal pulses along edges
      if (pulsesEnabled && edgeCount > 0 && glowSprite) {
        for (let p = 0; p < PULSE_COUNT; p += 1) {
          pulseT[p] += pulseSpeed[p] * dtSec;
          if (pulseT[p] >= 1) {
            const curEdge = pulseEdge[p];
            const arrivedNode = pulseDir[p] === 0 ? edgesB[curEdge] : edgesA[curEdge];
            const start = adjOffsets[arrivedNode];
            const end = adjOffsets[arrivedNode + 1];
            const deg = end - start;
            if (deg > 0) {
              const pick = start + Math.floor(Math.random() * deg);
              const nextEdge = adjEdges[pick];
              pulseEdge[p] = nextEdge;
              pulseDir[p] = edgesA[nextEdge] === arrivedNode ? 0 : 1;
            }
            pulseT[p] %= 1;
          }

          const e = pulseEdge[p];
          const fromNode = pulseDir[p] === 0 ? edgesA[e] : edgesB[e];
          const toNode = pulseDir[p] === 0 ? edgesB[e] : edgesA[e];
          const t = pulseT[p];

          const depthFactor = 0.35 + (projDepth[fromNode] + projDepth[toNode]) * 0.5 * 0.65;
          // Draw head + 2 short trailing glow dots along the same edge
          for (let trail = 2; trail >= 0; trail -= 1) {
            const tt = Math.max(0, t - trail * 0.09);
            const sx = projX[fromNode] + (projX[toNode] - projX[fromNode]) * tt;
            const sy = projY[fromNode] + (projY[toNode] - projY[fromNode]) * tt;
            const spriteSize = trail === 0 ? 15 : trail === 1 ? 10 : 7;
            ctx.globalAlpha = (trail === 0 ? 0.95 : trail === 1 ? 0.45 : 0.2) * depthFactor;
            ctx.drawImage(
              glowSprite,
              sx - spriteSize * 0.5,
              sy - spriteSize * 0.5,
              spriteSize,
              spriteSize,
            );
          }
        }
      }

      ctx.globalAlpha = 1;
    };

    const tick = (now: number) => {
      if (disposed || reducedMotion || !isVisible || !isPageVisible) {
        rafId = null;
        return;
      }

      if (prevTime === 0) prevTime = now;
      const rawDtMs = now - prevTime;
      const dtSec = Math.min(MAX_DT_SEC, Math.max(0.001, rawDtMs / 1000));
      prevTime = now;

      const tStart = performance.now();
      drawFrame(dtSec);
      const workMs = performance.now() - tStart;

      // Track rolling 60-frame budget
      windowSumMs += rawDtMs;
      windowCount += 1;
      devSumWorkMs += workMs;
      devFrames += 1;

      if (windowCount >= ADAPTIVE_WINDOW) {
        const avgFrameMs = windowSumMs / windowCount;
        windowSumMs = 0;
        windowCount = 0;
        if (avgFrameMs > ADAPTIVE_BUDGET_MS && adaptiveSteps < MAX_ADAPTIVE_STEPS) {
          adaptiveSteps += 1;
          activeDprCap = Math.max(1, activeDprCap - 0.5);
          pulsesEnabled = false;
          rebuildSizing();
        }
      }

      if (process.env.NODE_ENV === "development") {
        if (lastDevLogTime === 0) lastDevLogTime = now;
        if (now - lastDevLogTime >= 5000 && devFrames > 0) {
          const avgWork = (devSumWorkMs / devFrames).toFixed(2);
          console.debug(
            `[AICore NeuralSphere] nodes=${geom?.n ?? 0} avgWorkMs=${avgWork} dprCap=${activeDprCap}`,
          );
          devSumWorkMs = 0;
          devFrames = 0;
          lastDevLogTime = now;
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    const startLoopIfAllowed = () => {
      if (disposed) return;
      if (reducedMotion) {
        if (rafId !== null) {
          window.cancelAnimationFrame(rafId);
          rafId = null;
        }
        drawFrame(0);
        return;
      }
      if (isVisible && isPageVisible && rafId === null) {
        prevTime = 0;
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (reducedMotion || e.pointerType !== "mouse" || !finePointer) return;
      pointerClientX = e.clientX;
      pointerClientY = e.clientY;

      const vw = Math.max(1, window.innerWidth);
      const vh = Math.max(1, window.innerHeight);
      const nx = (e.clientX / vw - 0.5) * 2; // -1 .. 1
      const ny = (e.clientY / vh - 0.5) * 2;
      mouseTargetYaw = Math.max(-0.45, Math.min(0.45, nx * 0.45));
      mouseTargetTilt = Math.max(-0.3, Math.min(0.3, -ny * 0.3));

      const rect = canvas.getBoundingClientRect();
      pointerOverCanvas =
        e.clientX >= rect.left - 24 &&
        e.clientX <= rect.right + 24 &&
        e.clientY >= rect.top - 24 &&
        e.clientY <= rect.bottom + 24;
    };

    const onVisibilityChange = () => {
      isPageVisible = document.visibilityState !== "hidden";
      if (!isPageVisible && rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      } else if (isPageVisible) {
        startLoopIfAllowed();
      }
    };

    let resizeObserver: ResizeObserver | null = null;
    let intersectionObserver: IntersectionObserver | null = null;

    const init = () => {
      if (disposed) return;
      rebuildSizing();

      if (typeof ResizeObserver !== "undefined") {
        resizeObserver = new ResizeObserver(() => {
          if (resizeTimer !== null) window.clearTimeout(resizeTimer);
          resizeTimer = window.setTimeout(() => {
            rebuildSizing();
            if (reducedMotion) drawFrame(0);
          }, 100);
        });
        resizeObserver.observe(wrapper);
      }

      if (typeof IntersectionObserver !== "undefined") {
        intersectionObserver = new IntersectionObserver(
          (entries) => {
            const entry = entries[0];
            if (!entry) return;
            isVisible = entry.isIntersecting;
            if (!isVisible && rafId !== null) {
              window.cancelAnimationFrame(rafId);
              rafId = null;
            } else if (isVisible) {
              startLoopIfAllowed();
            }
          },
          { rootMargin: "100px" },
        );
        intersectionObserver.observe(wrapper);
      }

      if (finePointer && !reducedMotion) {
        window.addEventListener("pointermove", onPointerMove, { passive: true });
      }
      document.addEventListener("visibilitychange", onVisibilityChange);

      startLoopIfAllowed();
    };

    if ("requestIdleCallback" in window && typeof window.requestIdleCallback === "function") {
      idleHandle = window.requestIdleCallback(init, { timeout: 250 });
    } else {
      fallbackTimer = window.setTimeout(init, 200);
    }

    return () => {
      disposed = true;
      if (idleHandle !== null && "cancelIdleCallback" in window) {
        window.cancelIdleCallback(idleHandle);
      }
      if (fallbackTimer !== null) window.clearTimeout(fallbackTimer);
      if (resizeTimer !== null) window.clearTimeout(resizeTimer);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
      intersectionObserver?.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [ready, reducedMotion]);

  return (
    <div
      ref={wrapperRef}
      aria-hidden="true"
      className="pointer-events-none relative aspect-square w-[62%] rounded-full"
    >
      {/* Ambient radial core backlight */}
      <div className="ai-core-backdrop pointer-events-none absolute -inset-4 rounded-full" />

      {/* Subtle equatorial containment outline */}
      <div className="ai-core-outline pointer-events-none absolute inset-[8%] rounded-full border border-[var(--border)]" />

      <canvas
        ref={canvasRef}
        role="presentation"
        aria-hidden="true"
        className="pointer-events-none relative z-10 block h-full w-full"
      />

      {/* Glowing Orbitron monogram centred inside the sphere */}
      <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
        <span className="font-display text-glow ai-core-md inline-flex font-bold tracking-wider text-[var(--text)] select-none">
          {Array.from(initials).map((ch, idx) => (
            <span key={`${ch}-${idx}`} className="inline-block">
              {ch}
            </span>
          ))}
        </span>
      </div>
    </div>
  );
}
