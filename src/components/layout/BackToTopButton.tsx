"use client";

import { ArrowUp } from "lucide-react";
import { NeonButton } from "@/components/ui/NeonButton";
import { useReducedMotion } from "@/hooks/useReducedMotion";

/**
 * Client helper button for smooth-scrolling back to the top of the page.
 */
export function BackToTopButton() {
  const reducedMotion = useReducedMotion();

  const handleScrollTop = () => {
    window.scrollTo({
      top: 0,
      behavior: reducedMotion ? "auto" : "smooth",
    });
  };

  return (
    <NeonButton
      variant="ghost"
      size="sm"
      icon={<ArrowUp className="h-4 w-4" />}
      onClick={handleScrollTop}
      aria-label="Back to top"
    >
      Back to top
    </NeonButton>
  );
}
