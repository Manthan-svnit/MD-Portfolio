"use client";

import { useCallback, useEffect, useRef, useState, type MouseEvent } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from "framer-motion";
import { Mail, Menu, X } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { GithubIcon, LinkedinIcon } from "@/components/ui/icons";
import { siteConfig } from "@/data/site";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { scrollToSection } from "@/lib/scroll";
import { cn } from "@/lib/utils";

/**
 * Fixed top navigation bar with Framer Motion active underline, scroll-progress bar,
 * IntersectionObserver scroll-spy, and an accessible focus-trapped mobile drawer.
 */
export function Navbar() {
  const pathname = usePathname();
  const reducedMotion = useReducedMotion();
  const { scrollY, scrollYProgress } = useScroll();

  const [scrolled, setScrolled] = useState(false);
  const [activeHash, setActiveHash] = useState<string>("#home");
  const [openPathname, setOpenPathname] = useState<string | null>(null);
  const [scrollbarComp, setScrollbarComp] = useState(0);

  const menuOpen = openPathname === pathname;

  const menuButtonRef = useRef<HTMLButtonElement | null>(null);
  const mobileMenuRef = useRef<HTMLDivElement | null>(null);
  const firstMobileLinkRef = useRef<HTMLAnchorElement | null>(null);
  const wasMenuOpenRef = useRef(false);
  const restoreFocusRef = useRef(true);

  const isHome = pathname === "/";
  const activeHref = isHome ? activeHash : pathname === "/projects" ? "#projects" : null;

  useMotionValueEvent(scrollY, "change", (latest) => {
    const next = latest > 16;
    setScrolled((prev) => (prev === next ? prev : next));
  });

  // Scroll-spy for home page sections
  useEffect(() => {
    if (!isHome) return;

    const sectionEntries = siteConfig.navLinks
      .map((link) => {
        const id = link.href.startsWith("#") ? link.href.slice(1) : link.href;
        const el = document.getElementById(id);
        return el ? { href: link.href, el } : null;
      })
      .filter((item): item is { href: string; el: HTMLElement } => item !== null);

    if (sectionEntries.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveHash(`#${entry.target.id}`);
          }
        }
      },
      { rootMargin: "-45% 0px -50% 0px", threshold: 0 },
    );

    for (const item of sectionEntries) {
      observer.observe(item.el);
    }

    let rafId = 0;
    const syncBoundarySection = () => {
      rafId = 0;
      const y = window.scrollY;
      if (y <= 24) {
        setActiveHash(sectionEntries[0].href);
      } else if (window.innerHeight + y >= document.documentElement.scrollHeight - 24) {
        setActiveHash(sectionEntries[sectionEntries.length - 1].href);
      }
    };

    const onScroll = () => {
      if (rafId !== 0) return;
      rafId = window.requestAnimationFrame(syncBoundarySection);
    };

    syncBoundarySection();
    window.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", onScroll);
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [isHome]);

  // Close mobile menu if viewport widens to md+
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const onChange = (e: MediaQueryListEvent) => {
      if (e.matches) {
        restoreFocusRef.current = false;
        setOpenPathname(null);
      }
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const closeMenu = useCallback((restoreFocus = true) => {
    restoreFocusRef.current = restoreFocus;
    setOpenPathname(null);
  }, []);

  const toggleMenu = () => {
    if (menuOpen) {
      closeMenu(true);
    } else {
      const sbWidth = Math.max(0, window.innerWidth - document.documentElement.clientWidth);
      setScrollbarComp(sbWidth);
      restoreFocusRef.current = true;
      setOpenPathname(pathname);
    }
  };

  // Scroll lock, inert background, focus management, Escape & Tab trap
  useEffect(() => {
    const html = document.documentElement;
    const mainEl = document.getElementById("main");
    const footerEl = document.querySelector("footer");

    if (!menuOpen) {
      html.classList.remove("menu-open");
      html.style.paddingRight = "";
      mainEl?.removeAttribute("inert");
      footerEl?.removeAttribute("inert");

      if (wasMenuOpenRef.current) {
        wasMenuOpenRef.current = false;
        if (restoreFocusRef.current) {
          menuButtonRef.current?.focus();
        }
      }
      return;
    }

    wasMenuOpenRef.current = true;
    html.classList.add("menu-open");
    if (scrollbarComp > 0) {
      html.style.paddingRight = `${scrollbarComp}px`;
    }
    mainEl?.setAttribute("inert", "");
    footerEl?.setAttribute("inert", "");

    const focusRaf = window.requestAnimationFrame(() => {
      firstMobileLinkRef.current?.focus();
    });

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        closeMenu(true);
        return;
      }

      if (e.key === "Tab") {
        const container = mobileMenuRef.current;
        if (!container) return;

        const focusables = container.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
        );
        if (focusables.length === 0) return;

        const first = focusables[0];
        const last = focusables[focusables.length - 1];

        if (e.shiftKey) {
          if (document.activeElement === first || !container.contains(document.activeElement)) {
            e.preventDefault();
            last.focus();
          }
        } else if (document.activeElement === last || !container.contains(document.activeElement)) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener("keydown", onKeyDown);

    return () => {
      window.cancelAnimationFrame(focusRaf);
      document.removeEventListener("keydown", onKeyDown);
      html.classList.remove("menu-open");
      html.style.paddingRight = "";
      mainEl?.removeAttribute("inert");
      footerEl?.removeAttribute("inert");
    };
  }, [menuOpen, scrollbarComp, closeMenu]);

  const handleNavClick = (event: MouseEvent<HTMLAnchorElement>, rawHref: string) => {
    if (!isHome) {
      closeMenu(false);
      return;
    }

    if (!rawHref.startsWith("#")) return;

    event.preventDefault();
    closeMenu(false);
    setActiveHash(rawHref);
    scrollToSection(rawHref);
  };

  const githubUrl = siteConfig.socials.find((s) => s.label === "GitHub")?.url;
  const linkedinUrl = siteConfig.socials.find((s) => s.label === "LinkedIn")?.url;

  return (
    <>
      <header
        style={{
          paddingTop: "env(safe-area-inset-top)",
          paddingRight: menuOpen && scrollbarComp > 0 ? `${scrollbarComp}px` : undefined,
        }}
        className={cn(
          "fixed inset-x-0 top-0 z-[var(--z-nav)] w-full transition-[background-color,border-color,box-shadow,backdrop-filter] duration-250",
          scrolled || menuOpen
            ? "glass rounded-none border-x-0 border-t-0 border-b border-[var(--border)] shadow-[var(--glow-sm)]"
            : "border-b border-transparent bg-transparent",
        )}
      >
        <Container className="flex h-[var(--nav-height)] items-center justify-between gap-4">
          <Link
            href={isHome ? "#home" : "/#home"}
            onClick={(e) => handleNavClick(e, "#home")}
            className="inline-flex min-h-11 min-w-11 items-center gap-2.5 rounded-lg px-2 py-1.5 transition-opacity hover:opacity-90"
          >
            <span className="font-display text-glow text-lg font-bold tracking-[0.16em] text-[var(--neon)]">
              {siteConfig.initials}
            </span>
            <span className="font-display hidden text-sm font-semibold tracking-wider text-[var(--text)] sm:inline">
              Manthan
            </span>
            <span className="sr-only">Dhangar, home</span>
          </Link>

          {/* Desktop Navigation */}
          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-1 md:flex lg:gap-2"
          >
            {siteConfig.navLinks.map((link) => {
              const targetHref = isHome ? link.href : `/${link.href}`;
              const isActive = activeHref === link.href;
              const ariaCurrent = isActive ? (isHome ? "location" : "page") : undefined;

              return (
                <Link
                  key={link.href}
                  href={targetHref}
                  aria-current={ariaCurrent}
                  onClick={(e) => handleNavClick(e, link.href)}
                  className={cn(
                    "font-display relative inline-flex min-h-11 items-center px-2 py-2 text-[11px] tracking-[0.08em] uppercase transition-colors duration-200 lg:px-3.5 lg:text-xs lg:tracking-[0.12em]",
                    isActive
                      ? "text-[var(--neon)]"
                      : "text-[var(--text-muted)] hover:text-[var(--neon)]",
                  )}
                >
                  <span>{link.label}</span>
                  {isActive ? (
                    reducedMotion ? (
                      <span
                        aria-hidden="true"
                        className="neon-underline absolute right-2 bottom-1.5 left-2 !w-auto lg:right-3 lg:left-3"
                      />
                    ) : (
                      <motion.span
                        layoutId="nav-active-underline"
                        transition={{ type: "spring", stiffness: 380, damping: 32 }}
                        aria-hidden="true"
                        className="neon-underline absolute right-2 bottom-1.5 left-2 !w-auto lg:right-3 lg:left-3"
                      />
                    )
                  ) : null}
                </Link>
              );
            })}
          </nav>

          {/* Mobile Hamburger Toggle */}
          <button
            ref={menuButtonRef}
            type="button"
            onClick={toggleMenu}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-transparent text-[var(--text)] transition-colors hover:border-[var(--border)] hover:text-[var(--neon)] md:hidden"
          >
            {menuOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </Container>

        {/* Scroll Progress Bar */}
        {!reducedMotion ? (
          <motion.div
            aria-hidden="true"
            style={{ scaleX: scrollYProgress }}
            className="pointer-events-none absolute right-0 bottom-0 left-0 h-[2px] origin-left bg-[image:var(--gradient-neon)] shadow-[var(--glow-sm)]"
          />
        ) : null}
      </header>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {menuOpen ? (
          <div
            className="fixed inset-x-0 bottom-0 z-[var(--z-menu)] md:hidden"
            style={{ top: "calc(var(--nav-height) + env(safe-area-inset-top))" }}
          >
            {/* Backdrop */}
            <div
              aria-hidden="true"
              onClick={() => closeMenu(true)}
              className="absolute inset-0 bg-[var(--bg)]/70"
            />

            {/* Menu Panel */}
            <motion.div
              ref={mobileMenuRef}
              id="mobile-menu"
              role="dialog"
              aria-modal="true"
              aria-label="Mobile navigation"
              initial={reducedMotion ? false : { opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reducedMotion ? undefined : { opacity: 0, y: -12 }}
              transition={{ duration: reducedMotion ? 0 : 0.2, ease: "easeOut" }}
              className="glass-strong relative flex max-h-full flex-col justify-between overflow-y-auto border-b border-[var(--border-strong)] shadow-[var(--glow-md)]"
            >
              <Container className="py-4">
                <nav aria-label="Mobile navigation links">
                  <ul className="flex flex-col">
                    {siteConfig.navLinks.map((link, index) => {
                      const targetHref = isHome ? link.href : `/${link.href}`;
                      const isActive = activeHref === link.href;
                      const ariaCurrent = isActive ? (isHome ? "location" : "page") : undefined;

                      return (
                        <motion.li
                          key={link.href}
                          initial={reducedMotion ? false : { opacity: 0, x: -12 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{
                            duration: reducedMotion ? 0 : 0.2,
                            delay: reducedMotion ? 0 : index * 0.04,
                          }}
                          className="border-b border-[var(--border)] last:border-b-0"
                        >
                          <Link
                            ref={index === 0 ? firstMobileLinkRef : undefined}
                            href={targetHref}
                            aria-current={ariaCurrent}
                            onClick={(e) => handleNavClick(e, link.href)}
                            className={cn(
                              "font-display flex min-h-12 w-full items-center justify-between py-3 text-base tracking-[0.12em] uppercase transition-colors",
                              isActive
                                ? "text-glow text-[var(--neon)]"
                                : "text-[var(--text)] hover:text-[var(--neon)]",
                            )}
                          >
                            <span>{link.label}</span>
                            {isActive ? (
                              <span
                                aria-hidden="true"
                                className="h-2 w-2 rounded-full bg-[var(--neon)] shadow-[var(--glow-sm)]"
                              />
                            ) : null}
                          </Link>
                        </motion.li>
                      );
                    })}
                  </ul>
                </nav>

                {/* Bottom Social & Email Row */}
                <div className="mt-4 flex items-center justify-center gap-4 border-t border-[var(--border)] pt-4 pb-2">
                  {githubUrl ? (
                    <a
                      href={githubUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Manthan Dhangar on GitHub"
                      className="glass glass-hover inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-[var(--text)] hover:text-[var(--neon)]"
                    >
                      <GithubIcon size={20} />
                    </a>
                  ) : null}
                  {linkedinUrl ? (
                    <a
                      href={linkedinUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Manthan Dhangar on LinkedIn"
                      className="glass glass-hover inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-[var(--text)] hover:text-[var(--neon)]"
                    >
                      <LinkedinIcon size={20} />
                    </a>
                  ) : null}
                  <a
                    href={`mailto:${siteConfig.email}`}
                    aria-label={`Email ${siteConfig.email}`}
                    className="glass glass-hover inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-[var(--text)] hover:text-[var(--neon)]"
                  >
                    <Mail className="h-5 w-5" aria-hidden="true" />
                  </a>
                </div>
              </Container>
            </motion.div>
          </div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
