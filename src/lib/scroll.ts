export interface ScrollToSectionOptions {
  updateHash?: boolean;
}

/**
 * Scrolls to a section by ID (respecting prefers-reduced-motion), optionally updates
 * the URL hash with history.replaceState, and moves keyboard focus without scrolling.
 */
export function scrollToSection(id: string, opts?: ScrollToSectionOptions): boolean {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return false;
  }

  const cleanId = id.startsWith("#") ? id.slice(1) : id;
  if (!cleanId) return false;

  const target = document.getElementById(cleanId);
  if (!target) return false;

  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  target.scrollIntoView({
    behavior: prefersReduced ? "auto" : "smooth",
    block: "start",
  });

  if (opts?.updateHash !== false) {
    window.history.replaceState(null, "", `#${cleanId}`);
  }

  if (!target.hasAttribute("tabindex")) {
    target.setAttribute("tabindex", "-1");
  }
  target.focus({ preventScroll: true });

  return true;
}
