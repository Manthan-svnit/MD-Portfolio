"use client";

import { useMemo } from "react";
import { motion } from "framer-motion";
import { DomainCards } from "@/components/hero/DomainCards";
import { HudLabels } from "@/components/hero/HudLabels";
import { NeuralSphere } from "@/components/hero/NeuralSphere";
import { OrbitRings } from "@/components/hero/OrbitRings";
import { getResolvedHeroChips, getResolvedHeroDomains, heroScene, siteConfig } from "@/data/site";
import { useReducedMotion } from "@/hooks/useReducedMotion";

export interface AICoreSceneProps {
  ready: boolean;
}

/**
 * Hero AI Core showcase: decorative neural-mesh sphere, concentric orbital stack rings,
 * radar sweep, HUD telemetry labels, and compact domain tag cards.
 */
export function AICoreScene({ ready }: AICoreSceneProps) {
  const reducedMotion = useReducedMotion();
  const resolvedChips = useMemo(() => getResolvedHeroChips(), []);
  const resolvedDomains = useMemo(() => getResolvedHeroDomains(), []);

  const decorativeCore = (
    <div
      aria-hidden="true"
      className="ai-core-scene relative isolate flex aspect-square w-[clamp(260px,80vw,420px)] max-w-full items-center justify-center lg:w-full"
    >
      <HudLabels config={heroScene} />
      <OrbitRings innerChips={resolvedChips.inner} outerChips={resolvedChips.outer} />
      <NeuralSphere ready={ready} initials={siteConfig.initials} />
    </div>
  );

  return (
    <div
      data-print-hide="true"
      className="ai-core-wrapper relative flex w-full flex-col items-center lg:max-w-[520px] 2xl:max-w-[600px]"
    >
      {reducedMotion ? (
        <div className="flex w-full max-w-[420px] justify-center lg:max-w-none">
          {decorativeCore}
        </div>
      ) : (
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={ready ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.96 }}
          transition={{ duration: 0.7, delay: ready ? 1.2 : 0, ease: "easeOut" }}
          className="flex w-full max-w-[420px] justify-center lg:max-w-none"
        >
          {decorativeCore}
        </motion.div>
      )}

      <DomainCards domains={resolvedDomains} ready={ready} />
    </div>
  );
}
