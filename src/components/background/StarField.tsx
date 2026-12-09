"use client";

import { useEffect, useRef } from "react";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { parseCssColor, type RgbColor } from "@/lib/color";

interface StarFieldConfig {
  readonly densityAreaPx: number;
  readonly minStars: number;
  readonly maxStarsDesktop: number;
  readonly maxStarsMobile: number;
  readonly mobileBreakpointPx: number;
  readonly starRadiusMin: number;
  readonly starRadiusMax: number;
  readonly brightStarRatio: number;
  readonly brightRadiusMin: number;
  readonly brightRadiusMax: number;
  readonly speedMin: number;
  readonly speedMax: number;
  readonly twinkleAlphaMin: number;
  readonly twinkleAlphaMax: number;
  readonly twinkleSpeedMin: number;
  readonly twinkleSpeedMax: number;
  readonly hoverRadiusMouse: number;
  readonly hoverRadiusTouch: number;
  readonly linkDistance: number;
  readonly maxLinkedStars: number;
  readonly lineMaxAlpha: number;
  readonly lineWidth: number;
  readonly fadeInMs: number;
  readonly fadeOutMs: number;
  readonly maxDpr: number;
  readonly maxDeltaMs: number;
  readonly resizeDebounceMs: number;
  readonly touchHeightIgnorePx: number;
  readonly adaptiveWindowFrames: number;
  readonly adaptiveFrameBudgetMs: number;
  readonly adaptiveReductionFactor: number;
  readonly maxAdaptiveSteps: number;
  readonly devLogIntervalMs: number;
}

const CONFIG: StarFieldConfig = {
  densityAreaPx: 14000,
  minStars: 45,
  maxStarsDesktop: 170,
  maxStarsMobile: 70,
  mobileBreakpointPx: 768,
  starRadiusMin: 0.5,
  starRadiusMax: 1.8,
  brightStarRatio: 0.08,
  brightRadiusMin: 1.8,
  brightRadiusMax: 2.6,
  speedMin: 2,
  speedMax: 10,
  twinkleAlphaMin: 0.35,
  twinkleAlphaMax: 1,
  twinkleSpeedMin: 0.8,
  twinkleSpeedMax: 2.2,
  hoverRadiusMouse: 170,
  hoverRadiusTouch: 130,
  linkDistance: 110,
  maxLinkedStars: 14,
  lineMaxAlpha: 0.55,
  lineWidth: 1,
  fadeInMs: 150,
  fadeOutMs: 600,
  maxDpr: 2,
  maxDeltaMs: 50,
  resizeDebounceMs: 150,
  touchHeightIgnorePx: 150,
  adaptiveWindowFrames: 60,
  adaptiveFrameBudgetMs: 24,
  adaptiveReductionFactor: 0.75,
  maxAdaptiveSteps: 2,
  devLogIntervalMs: 5000,
};

const TWO_PI = Math.PI * 2;
const STAR_ALPHA_BUCKETS = 16;
const LINE_ALPHA_BUCKETS = 16;
const CAPACITY = CONFIG.maxStarsDesktop;
const MAX_LINES = CONFIG.maxLinkedStars + (CONFIG.maxLinkedStars * (CONFIG.maxLinkedStars - 1)) / 2;

function blendRgb(a: RgbColor, b: RgbColor, t: number): RgbColor {
  return {
    r: Math.round(a.r + (b.r - a.r) * t),
    g: Math.round(a.g + (b.g - a.g) * t),
    b: Math.round(a.b + (b.b - a.b) * t),
  };
}

function createGlowSprite(coreColor: RgbColor, glowColor: RgbColor): HTMLCanvasElement {
  const sprite = document.createElement("canvas");
  const size = 64;
  const half = size / 2;
  sprite.width = size;
  sprite.height = size;

  const sctx = sprite.getContext("2d");
  if (!sctx) return sprite;

  const grad = sctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0, `rgba(${coreColor.r}, ${coreColor.g}, ${coreColor.b}, 1)`);
  grad.addColorStop(0.18, `rgba(${coreColor.r}, ${coreColor.g}, ${coreColor.b}, 0.9)`);
  grad.addColorStop(0.4, `rgba(${glowColor.r}, ${glowColor.g}, ${glowColor.b}, 0.45)`);
  grad.addColorStop(0.75, `rgba(${glowColor.r}, ${glowColor.g}, ${glowColor.b}, 0.1)`);
  grad.addColorStop(1, `rgba(${glowColor.r}, ${glowColor.g}, ${glowColor.b}, 0)`);

  sctx.fillStyle = grad;
  sctx.fillRect(0, 0, size, size);
  return sprite;
}

function computeTargetCount(width: number, height: number, adaptiveStep: number): number {
  const area = Math.max(1, width) * Math.max(1, height);
  const raw = Math.round(area / CONFIG.densityAreaPx);
  const maxAllowed =
    width < CONFIG.mobileBreakpointPx ? CONFIG.maxStarsMobile : CONFIG.maxStarsDesktop;
  let target = Math.max(CONFIG.minStars, Math.min(maxAllowed, raw));

  for (let s = 0; s < adaptiveStep; s++) {
    target = Math.max(16, Math.floor(target * CONFIG.adaptiveReductionFactor));
  }
  return Math.min(CAPACITY, target);
}

/**
 * Full-screen interactive starfield canvas with pointer-reactive neon constellations,
 * zero per-frame allocations, adaptive quality scaling, and reduced-motion support.
 */
export function StarField() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const reducedMotion = useReducedMotion();
  const reducedMotionRef = useRef(reducedMotion);

  const drawStaticRef = useRef<(() => void) | null>(null);
  const startLoopRef = useRef<(() => void) | null>(null);
  const stopLoopRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    const rootStyles = getComputedStyle(document.documentElement);
    const neonColor = parseCssColor(rootStyles.getPropertyValue("--neon"));
    const textColor = parseCssColor(rootStyles.getPropertyValue("--text"));

    const paleStarRgb = blendRgb(textColor, neonColor, 0.15);
    const tintedStarRgb = blendRgb(textColor, neonColor, 0.55);
    const glowSprite = createGlowSprite(paleStarRgb, neonColor);

    const starFillStyles: string[] = new Array(2 * STAR_ALPHA_BUCKETS);
    for (let b = 0; b < STAR_ALPHA_BUCKETS; b++) {
      const alpha =
        CONFIG.twinkleAlphaMin +
        (b / (STAR_ALPHA_BUCKETS - 1)) * (CONFIG.twinkleAlphaMax - CONFIG.twinkleAlphaMin);
      const aStr = alpha.toFixed(3);
      starFillStyles[b] = `rgba(${paleStarRgb.r}, ${paleStarRgb.g}, ${paleStarRgb.b}, ${aStr})`;
      starFillStyles[STAR_ALPHA_BUCKETS + b] =
        `rgba(${tintedStarRgb.r}, ${tintedStarRgb.g}, ${tintedStarRgb.b}, ${aStr})`;
    }

    const lineStrokeStyles: string[] = new Array(LINE_ALPHA_BUCKETS);
    for (let b = 0; b < LINE_ALPHA_BUCKETS; b++) {
      const alpha = ((b + 1) / LINE_ALPHA_BUCKETS) * CONFIG.lineMaxAlpha;
      lineStrokeStyles[b] =
        `rgba(${neonColor.r}, ${neonColor.g}, ${neonColor.b}, ${alpha.toFixed(3)})`;
    }

    // Preallocated typed-array storage (zero allocations per frame)
    const starX = new Float32Array(CAPACITY);
    const starY = new Float32Array(CAPACITY);
    const starVx = new Float32Array(CAPACITY);
    const starVy = new Float32Array(CAPACITY);
    const starRadius = new Float32Array(CAPACITY);
    const starPhase = new Float32Array(CAPACITY);
    const starTwinkleSpeed = new Float32Array(CAPACITY);
    const starIsBright = new Uint8Array(CAPACITY);
    const starIsTinted = new Uint8Array(CAPACITY);
    const starNearBoost = new Float32Array(CAPACITY);
    const starNext = new Int16Array(CAPACITY);
    const bucketHead = new Int16Array(2 * STAR_ALPHA_BUCKETS);

    const nearIndices = new Uint16Array(CONFIG.maxLinkedStars);
    const nearDistSq = new Float32Array(CONFIG.maxLinkedStars);
    const lineCoords = new Float32Array(MAX_LINES * 4);
    const lineBucket = new Uint8Array(MAX_LINES);
    const lineBucketUsed = new Uint8Array(LINE_ALPHA_BUCKETS);

    let viewWidth = window.innerWidth;
    let viewHeight = window.innerHeight;
    let adaptiveStep = 0;
    let currentMaxDpr = CONFIG.maxDpr;
    let activeCount = 0;

    function initStar(index: number, width: number, height: number) {
      starX[index] = Math.random() * width;
      starY[index] = Math.random() * height;

      const angle = Math.random() * TWO_PI;
      const speed = CONFIG.speedMin + Math.random() * (CONFIG.speedMax - CONFIG.speedMin);
      starVx[index] = Math.cos(angle) * speed;
      starVy[index] = Math.sin(angle) * speed;

      const bright = Math.random() < CONFIG.brightStarRatio ? 1 : 0;
      starIsBright[index] = bright;
      starRadius[index] = bright
        ? CONFIG.brightRadiusMin + Math.random() * (CONFIG.brightRadiusMax - CONFIG.brightRadiusMin)
        : CONFIG.starRadiusMin + Math.random() * (CONFIG.starRadiusMax - CONFIG.starRadiusMin);

      starPhase[index] = Math.random() * TWO_PI;
      starTwinkleSpeed[index] =
        CONFIG.twinkleSpeedMin + Math.random() * (CONFIG.twinkleSpeedMax - CONFIG.twinkleSpeedMin);
      starIsTinted[index] = Math.random() < 0.25 ? 1 : 0;
      starNearBoost[index] = 0;
    }

    function applyCanvasSize(width: number, height: number) {
      const dpr = Math.min(window.devicePixelRatio || 1, currentMaxDpr);
      canvas!.width = Math.max(1, Math.round(width * dpr));
      canvas!.height = Math.max(1, Math.round(height * dpr));
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    applyCanvasSize(viewWidth, viewHeight);
    activeCount = computeTargetCount(viewWidth, viewHeight, adaptiveStep);
    for (let i = 0; i < activeCount; i++) {
      initStar(i, viewWidth, viewHeight);
    }

    // Pointer state in local closure refs (no React state updates)
    let pointerX = -9999;
    let pointerY = -9999;
    let pointerType = "mouse";
    let pointerActive = false;
    let constellationIntensity = 0;

    let rafId = 0;
    let isRunning = false;
    let lastTimestamp = 0;
    let elapsedSec = 0;

    // Adaptive quality & dev telemetry accumulators
    let frameTimeSum = 0;
    let frameCount = 0;
    let devTimeSum = 0;
    let devFrameCount = 0;
    let lastDevLogTime = performance.now();

    function drawStaticStars() {
      ctx!.clearRect(0, 0, viewWidth, viewHeight);
      bucketHead.fill(-1);

      const staticBucket = Math.floor((STAR_ALPHA_BUCKETS - 1) * 0.6);

      for (let i = 0; i < activeCount; i++) {
        if (starIsBright[i] === 1) {
          const r = starRadius[i];
          const spriteSize = r * 8;
          const halfSprite = spriteSize * 0.5;
          ctx!.globalAlpha = 0.85;
          ctx!.drawImage(
            glowSprite,
            starX[i] - halfSprite,
            starY[i] - halfSprite,
            spriteSize,
            spriteSize,
          );
          ctx!.globalAlpha = 1;
        } else {
          const bIdx = starIsTinted[i] * STAR_ALPHA_BUCKETS + staticBucket;
          starNext[i] = bucketHead[bIdx];
          bucketHead[bIdx] = i;
        }
      }

      for (let b = 0; b < 2 * STAR_ALPHA_BUCKETS; b++) {
        let idx = bucketHead[b];
        if (idx === -1) continue;

        ctx!.fillStyle = starFillStyles[b];
        ctx!.beginPath();
        while (idx !== -1) {
          const r = starRadius[idx];
          const sx = starX[idx];
          const sy = starY[idx];
          if (r < 1) {
            ctx!.rect(sx - r, sy - r, r * 2, r * 2);
          } else {
            ctx!.moveTo(sx + r, sy);
            ctx!.arc(sx, sy, r, 0, TWO_PI);
          }
          idx = starNext[idx];
        }
        ctx!.fill();
      }
    }

    function stepFrame(now: number) {
      if (!isRunning) return;

      const rawDtMs = lastTimestamp === 0 ? 16.67 : now - lastTimestamp;
      const dtMs = Math.min(CONFIG.maxDeltaMs, Math.max(0, rawDtMs));
      const dtSec = dtMs * 0.001;

      if (lastTimestamp !== 0) {
        frameTimeSum += rawDtMs;
        frameCount += 1;

        if (process.env.NODE_ENV === "development") {
          devTimeSum += rawDtMs;
          devFrameCount += 1;
          if (now - lastDevLogTime >= CONFIG.devLogIntervalMs && devFrameCount > 0) {
            console.info(
              `[StarField] avg frame: ${(devTimeSum / devFrameCount).toFixed(2)} ms | stars: ${activeCount}`,
            );
            devTimeSum = 0;
            devFrameCount = 0;
            lastDevLogTime = now;
          }
        }

        if (frameCount >= CONFIG.adaptiveWindowFrames) {
          const avgMs = frameTimeSum / frameCount;
          frameTimeSum = 0;
          frameCount = 0;

          if (avgMs > CONFIG.adaptiveFrameBudgetMs && adaptiveStep < CONFIG.maxAdaptiveSteps) {
            adaptiveStep += 1;
            activeCount = Math.max(16, Math.floor(activeCount * CONFIG.adaptiveReductionFactor));
            currentMaxDpr = adaptiveStep === 1 ? 1.5 : 1;
            applyCanvasSize(viewWidth, viewHeight);
          }
        }
      }

      lastTimestamp = now;
      elapsedSec += dtSec;

      // Smooth constellation intensity
      if (pointerActive) {
        constellationIntensity = Math.min(1, constellationIntensity + dtMs / CONFIG.fadeInMs);
      } else {
        constellationIntensity = Math.max(0, constellationIntensity - dtMs / CONFIG.fadeOutMs);
      }

      // 1. Update star positions and reset pointer boost
      for (let i = 0; i < activeCount; i++) {
        let sx = starX[i] + starVx[i] * dtSec;
        let sy = starY[i] + starVy[i] * dtSec;

        if (sx < 0) sx += viewWidth;
        else if (sx >= viewWidth) sx -= viewWidth;

        if (sy < 0) sy += viewHeight;
        else if (sy >= viewHeight) sy -= viewHeight;

        starX[i] = sx;
        starY[i] = sy;
        starNearBoost[i] = 0;
      }

      ctx!.clearRect(0, 0, viewWidth, viewHeight);

      // 2. Constellation lines & boost near pointer
      if (constellationIntensity > 0.01) {
        const hoverRadius =
          pointerType === "touch" ? CONFIG.hoverRadiusTouch : CONFIG.hoverRadiusMouse;
        const hoverRadiusSq = hoverRadius * hoverRadius;
        const linkDistSq = CONFIG.linkDistance * CONFIG.linkDistance;

        let nearCount = 0;
        let maxSlot = 0;
        let maxSlotDistSq = -1;

        for (let i = 0; i < activeCount; i++) {
          const dx = starX[i] - pointerX;
          const dy = starY[i] - pointerY;
          const dSq = dx * dx + dy * dy;
          if (dSq > hoverRadiusSq) continue;

          if (nearCount < CONFIG.maxLinkedStars) {
            nearIndices[nearCount] = i;
            nearDistSq[nearCount] = dSq;
            if (dSq > maxSlotDistSq) {
              maxSlotDistSq = dSq;
              maxSlot = nearCount;
            }
            nearCount += 1;
          } else if (dSq < maxSlotDistSq) {
            nearIndices[maxSlot] = i;
            nearDistSq[maxSlot] = dSq;
            maxSlotDistSq = -1;
            for (let k = 0; k < nearCount; k++) {
              if (nearDistSq[k] > maxSlotDistSq) {
                maxSlotDistSq = nearDistSq[k];
                maxSlot = k;
              }
            }
          }
        }

        if (nearCount > 0) {
          let lineCount = 0;
          lineBucketUsed.fill(0);

          for (let k = 0; k < nearCount; k++) {
            const idx = nearIndices[k];
            const dist = Math.sqrt(nearDistSq[k]);
            const falloff = 1 - dist / hoverRadius;
            starNearBoost[idx] = falloff;

            const alpha = CONFIG.lineMaxAlpha * constellationIntensity * falloff;
            if (alpha > 0.01 && lineCount < MAX_LINES) {
              const b = Math.min(
                LINE_ALPHA_BUCKETS - 1,
                Math.max(0, Math.floor((alpha / CONFIG.lineMaxAlpha) * LINE_ALPHA_BUCKETS)),
              );
              const off = lineCount * 4;
              lineCoords[off] = pointerX;
              lineCoords[off + 1] = pointerY;
              lineCoords[off + 2] = starX[idx];
              lineCoords[off + 3] = starY[idx];
              lineBucket[lineCount] = b;
              lineBucketUsed[b] = 1;
              lineCount += 1;
            }
          }

          for (let a = 0; a < nearCount; a++) {
            const ia = nearIndices[a];
            const ax = starX[ia];
            const ay = starY[ia];
            for (let bIdx = a + 1; bIdx < nearCount; bIdx++) {
              const ib = nearIndices[bIdx];
              const pdx = ax - starX[ib];
              const pdy = ay - starY[ib];
              const pdSq = pdx * pdx + pdy * pdy;
              if (pdSq >= linkDistSq) continue;

              const pdist = Math.sqrt(pdSq);
              const falloff = 1 - pdist / CONFIG.linkDistance;
              const alpha = CONFIG.lineMaxAlpha * constellationIntensity * falloff;
              if (alpha > 0.01 && lineCount < MAX_LINES) {
                const b = Math.min(
                  LINE_ALPHA_BUCKETS - 1,
                  Math.max(0, Math.floor((alpha / CONFIG.lineMaxAlpha) * LINE_ALPHA_BUCKETS)),
                );
                const off = lineCount * 4;
                lineCoords[off] = ax;
                lineCoords[off + 1] = ay;
                lineCoords[off + 2] = starX[ib];
                lineCoords[off + 3] = starY[ib];
                lineBucket[lineCount] = b;
                lineBucketUsed[b] = 1;
                lineCount += 1;
              }
            }
          }

          if (lineCount > 0) {
            ctx!.lineWidth = CONFIG.lineWidth;
            for (let b = 0; b < LINE_ALPHA_BUCKETS; b++) {
              if (lineBucketUsed[b] === 0) continue;
              ctx!.strokeStyle = lineStrokeStyles[b];
              ctx!.beginPath();
              for (let l = 0; l < lineCount; l++) {
                if (lineBucket[l] !== b) continue;
                const off = l * 4;
                ctx!.moveTo(lineCoords[off], lineCoords[off + 1]);
                ctx!.lineTo(lineCoords[off + 2], lineCoords[off + 3]);
              }
              ctx!.stroke();
            }
          }
        }
      }

      // 3. Draw stars batched by alpha bucket + bright star glow sprites
      bucketHead.fill(-1);
      const alphaSpan = CONFIG.twinkleAlphaMax - CONFIG.twinkleAlphaMin;

      for (let i = 0; i < activeCount; i++) {
        const wave = 0.5 * (1 + Math.sin(elapsedSec * starTwinkleSpeed[i] + starPhase[i]));
        const boost = starNearBoost[i];
        let alpha = CONFIG.twinkleAlphaMin + wave * alphaSpan;
        if (boost > 0) {
          alpha = Math.min(1, alpha + boost * 0.4);
        }

        if (starIsBright[i] === 1) {
          const r = starRadius[i] * (1 + boost * 0.35);
          const spriteSize = r * 8;
          const halfSprite = spriteSize * 0.5;
          ctx!.globalAlpha = alpha;
          ctx!.drawImage(
            glowSprite,
            starX[i] - halfSprite,
            starY[i] - halfSprite,
            spriteSize,
            spriteSize,
          );
          ctx!.globalAlpha = 1;
        } else {
          const norm = Math.max(0, Math.min(1, (alpha - CONFIG.twinkleAlphaMin) / alphaSpan));
          const alphaBucket = Math.min(
            STAR_ALPHA_BUCKETS - 1,
            Math.floor(norm * (STAR_ALPHA_BUCKETS - 1)),
          );
          const bIdx = starIsTinted[i] * STAR_ALPHA_BUCKETS + alphaBucket;
          starNext[i] = bucketHead[bIdx];
          bucketHead[bIdx] = i;
        }
      }

      for (let b = 0; b < 2 * STAR_ALPHA_BUCKETS; b++) {
        let idx = bucketHead[b];
        if (idx === -1) continue;

        ctx!.fillStyle = starFillStyles[b];
        ctx!.beginPath();
        while (idx !== -1) {
          const boost = starNearBoost[idx];
          const r = starRadius[idx] * (1 + boost * 0.45);
          const sx = starX[idx];
          const sy = starY[idx];
          if (r < 1) {
            ctx!.rect(sx - r, sy - r, r * 2, r * 2);
          } else {
            ctx!.moveTo(sx + r, sy);
            ctx!.arc(sx, sy, r, 0, TWO_PI);
          }
          idx = starNext[idx];
        }
        ctx!.fill();
      }

      rafId = window.requestAnimationFrame(stepFrame);
    }

    function startLoop() {
      if (isRunning || reducedMotionRef.current || document.visibilityState === "hidden") {
        return;
      }
      isRunning = true;
      lastTimestamp = 0;
      rafId = window.requestAnimationFrame(stepFrame);
    }

    function stopLoop() {
      isRunning = false;
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    }

    drawStaticRef.current = drawStaticStars;
    startLoopRef.current = startLoop;
    stopLoopRef.current = stopLoop;

    // Pointer listeners
    function onPointerMove(e: PointerEvent) {
      pointerX = e.clientX;
      pointerY = e.clientY;
      pointerType = e.pointerType || "mouse";
      pointerActive = true;
    }

    function onPointerDown(e: PointerEvent) {
      pointerX = e.clientX;
      pointerY = e.clientY;
      pointerType = e.pointerType || "touch";
      pointerActive = true;
    }

    function onPointerUpOrCancel(e: PointerEvent) {
      if (e.pointerType && e.pointerType !== "mouse") {
        pointerActive = false;
      }
    }

    function onPointerLeaveDoc(e: PointerEvent) {
      if (!e.pointerType || e.pointerType === "mouse") {
        pointerActive = false;
      }
    }

    function onWindowBlur() {
      pointerActive = false;
    }

    function onVisibilityChange() {
      if (document.visibilityState === "hidden") {
        pointerActive = false;
        stopLoop();
      } else if (reducedMotionRef.current) {
        drawStaticStars();
      } else {
        startLoop();
      }
    }

    // Debounced resize without reshuffling existing stars
    let resizeTimer: number | null = null;
    function handleResize() {
      const nextWidth = window.innerWidth;
      const nextHeight = window.innerHeight;
      const isTouchContext =
        pointerType === "touch" || window.matchMedia("(pointer: coarse)").matches;

      if (
        isTouchContext &&
        Math.abs(nextWidth - viewWidth) < 1 &&
        Math.abs(nextHeight - viewHeight) < CONFIG.touchHeightIgnorePx
      ) {
        return;
      }

      const scaleX = viewWidth > 0 ? nextWidth / viewWidth : 1;
      const scaleY = viewHeight > 0 ? nextHeight / viewHeight : 1;

      for (let i = 0; i < activeCount; i++) {
        starX[i] *= scaleX;
        starY[i] *= scaleY;
      }

      viewWidth = nextWidth;
      viewHeight = nextHeight;
      applyCanvasSize(viewWidth, viewHeight);

      const nextTarget = computeTargetCount(viewWidth, viewHeight, adaptiveStep);
      if (nextTarget > activeCount) {
        for (let i = activeCount; i < nextTarget; i++) {
          initStar(i, viewWidth, viewHeight);
        }
      }
      activeCount = nextTarget;

      if (reducedMotionRef.current) {
        drawStaticStars();
      }
    }

    function onResize() {
      if (resizeTimer !== null) {
        window.clearTimeout(resizeTimer);
      }
      resizeTimer = window.setTimeout(() => {
        resizeTimer = null;
        handleResize();
      }, CONFIG.resizeDebounceMs);
    }

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    window.addEventListener("pointerup", onPointerUpOrCancel, { passive: true });
    window.addEventListener("pointercancel", onPointerUpOrCancel, { passive: true });
    window.addEventListener("blur", onWindowBlur);
    window.addEventListener("resize", onResize, { passive: true });
    document.documentElement.addEventListener("pointerleave", onPointerLeaveDoc);
    document.addEventListener("visibilitychange", onVisibilityChange);

    if (reducedMotionRef.current) {
      drawStaticStars();
    } else {
      startLoop();
    }

    return () => {
      stopLoop();
      if (resizeTimer !== null) {
        window.clearTimeout(resizeTimer);
      }
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointerup", onPointerUpOrCancel);
      window.removeEventListener("pointercancel", onPointerUpOrCancel);
      window.removeEventListener("blur", onWindowBlur);
      window.removeEventListener("resize", onResize);
      document.documentElement.removeEventListener("pointerleave", onPointerLeaveDoc);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      drawStaticRef.current = null;
      startLoopRef.current = null;
      stopLoopRef.current = null;
    };
  }, []);

  // React to live changes in prefers-reduced-motion
  useEffect(() => {
    reducedMotionRef.current = reducedMotion;
    if (reducedMotion) {
      stopLoopRef.current?.();
      drawStaticRef.current?.();
    } else {
      startLoopRef.current?.();
    }
  }, [reducedMotion]);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 z-[var(--z-bg)] h-full w-full"
      aria-hidden="true"
      role="presentation"
    />
  );
}
