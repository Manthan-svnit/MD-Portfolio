"use client";

import {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { siteConfig } from "@/data/site";

const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() ?? "";
const TURNSTILE_SCRIPT_SRC =
  "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

/**
 * Turnstile visibility mode.
 * - "always": widget is visibly rendered above the submit button so visitors see
 *   the security check immediately and narrow-screen layout stays predictable.
 * - "interaction-only": widget stays hidden unless Cloudflare requires an
 *   interactive challenge (reduces vertical footprint, but looks invisible).
 * - "execute": manual programmatic execution only.
 */
const TURNSTILE_APPEARANCE: "always" | "interaction-only" | "execute" = "always";
const COMPACT_WIDTH_THRESHOLD_PX = 300;

export const isTurnstileEnabled = TURNSTILE_SITE_KEY.length > 0;

type TurnstileSizeMode = "flexible" | "compact";

interface TurnstileRenderOptions {
  sitekey: string;
  theme?: "light" | "dark" | "auto";
  appearance?: "always" | "execute" | "interaction-only";
  size?: "normal" | "compact" | "flexible";
  retry?: "auto" | "never";
  callback?: (token: string) => void;
  "expired-callback"?: () => void;
  "error-callback"?: (errorCode?: string) => void;
}

interface TurnstileApi {
  render: (container: HTMLElement, options: TurnstileRenderOptions) => string;
  reset: (widgetId?: string) => void;
  remove: (widgetId?: string) => void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

export interface TurnstileWidgetHandle {
  enabled: boolean;
  getToken: () => string;
  reset: () => void;
  triggerLoad: () => void;
  waitForToken: (timeoutMs: number) => Promise<string>;
}

let scriptLoadPromise: Promise<TurnstileApi | null> | null = null;

function logTurnstileDev(message: string, level: "info" | "warn" = "info"): void {
  if (process.env.NODE_ENV !== "development") {
    return;
  }
  if (level === "warn") {
    console.warn(message);
  } else {
    console.info(message);
  }
}

function loadTurnstileScript(): Promise<TurnstileApi | null> {
  if (typeof window === "undefined") {
    return Promise.resolve(null);
  }
  if (window.turnstile) {
    return Promise.resolve(window.turnstile);
  }
  if (scriptLoadPromise) {
    return scriptLoadPromise;
  }

  scriptLoadPromise = new Promise<TurnstileApi | null>((resolve) => {
    const finish = (api: TurnstileApi | null) => {
      if (!api) {
        scriptLoadPromise = null;
      } else {
        logTurnstileDev("[turnstile] script_loaded");
      }
      resolve(api);
    };

    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${TURNSTILE_SCRIPT_SRC}"]`,
    );
    if (existing) {
      if (window.turnstile) {
        finish(window.turnstile);
        return;
      }
      const onExistingLoad = () => finish(window.turnstile ?? null);
      const onExistingError = () => finish(null);
      existing.addEventListener("load", onExistingLoad, { once: true });
      existing.addEventListener("error", onExistingError, { once: true });
      return;
    }

    const script = document.createElement("script");
    script.src = TURNSTILE_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.addEventListener(
      "load",
      () => {
        finish(window.turnstile ?? null);
      },
      { once: true },
    );
    script.addEventListener(
      "error",
      () => {
        finish(null);
      },
      { once: true },
    );
    document.head.appendChild(script);
  });

  return scriptLoadPromise;
}

function resolveSizeMode(container: HTMLElement | null): TurnstileSizeMode {
  if (!container) {
    return "compact";
  }
  const width = container.getBoundingClientRect().width || container.clientWidth;
  return width >= COMPACT_WIDTH_THRESHOLD_PX ? "flexible" : "compact";
}

export interface TurnstileWidgetProps {
  fallbackEmail?: string;
}

/**
 * Lazy-loaded Cloudflare Turnstile widget rendered visibly in dark mode above the
 * contact submit button. Chooses flexible (>= 300px) or compact (< 300px) sizing
 * from container width via ResizeObserver without per-frame React state updates.
 */
export const TurnstileWidget = forwardRef<TurnstileWidgetHandle, TurnstileWidgetProps>(
  function TurnstileWidget({ fallbackEmail }, ref) {
    const captionId = useId();
    const containerRef = useRef<HTMLDivElement | null>(null);
    const widgetIdRef = useRef<string | null>(null);
    const tokenRef = useRef<string>("");
    const hasErrorRef = useRef(false);
    const loadingStartedRef = useRef(false);
    const waitersRef = useRef<Array<(token: string) => void>>([]);
    const unmountedRef = useRef(false);
    const renderedSizeRef = useRef<TurnstileSizeMode | null>(null);
    const [loadFailed, setLoadFailed] = useState(false);

    const flushWaiters = useCallback((token: string) => {
      const waiters = waitersRef.current;
      if (waiters.length === 0) return;
      waitersRef.current = [];
      for (const resolve of waiters) {
        resolve(token);
      }
    }, []);

    const renderIntoContainer = useCallback(
      (api: TurnstileApi, container: HTMLDivElement, sizeMode: TurnstileSizeMode) => {
        try {
          const widgetId = api.render(container, {
            sitekey: TURNSTILE_SITE_KEY,
            theme: "dark",
            appearance: TURNSTILE_APPEARANCE,
            size: sizeMode,
            retry: "auto",
            callback: (token: string) => {
              hasErrorRef.current = false;
              tokenRef.current = token;
              logTurnstileDev("[turnstile] token_received");
              flushWaiters(token);
            },
            "expired-callback": () => {
              hasErrorRef.current = false;
              tokenRef.current = "";
            },
            "error-callback": (errorCode?: string) => {
              hasErrorRef.current = true;
              tokenRef.current = "";
              logTurnstileDev(`[turnstile] error code=${errorCode ?? "unknown"}`, "warn");
              flushWaiters("");
            },
          });
          widgetIdRef.current = widgetId;
          renderedSizeRef.current = sizeMode;
          logTurnstileDev(`[turnstile] widget_rendered id=${widgetId}`);
        } catch {
          flushWaiters("");
        }
      },
      [flushWaiters],
    );

    const ensureMountedWidget = useCallback(async () => {
      if (!isTurnstileEnabled || loadingStartedRef.current || unmountedRef.current) {
        return;
      }
      loadingStartedRef.current = true;

      const api = await loadTurnstileScript();
      if (!api) {
        if (!unmountedRef.current) {
          logTurnstileDev("[turnstile] script_load_failed", "warn");
          setLoadFailed(true);
        }
        flushWaiters("");
        return;
      }

      if (unmountedRef.current || !containerRef.current || widgetIdRef.current !== null) {
        flushWaiters(tokenRef.current);
        return;
      }

      const sizeMode = resolveSizeMode(containerRef.current);
      renderIntoContainer(api, containerRef.current, sizeMode);
    }, [flushWaiters, renderIntoContainer]);

    useEffect(() => {
      unmountedRef.current = false;
      loadingStartedRef.current = false;
      if (!isTurnstileEnabled) {
        return undefined;
      }

      const container = containerRef.current;
      if (!container) {
        return undefined;
      }

      const intersectionObserver = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) {
            void ensureMountedWidget();
            intersectionObserver.disconnect();
          }
        },
        { rootMargin: "400px" },
      );

      intersectionObserver.observe(container);

      const resizeObserver = new ResizeObserver((entries) => {
        const entry = entries[0];
        if (!entry) {
          return;
        }
        const nextMode: TurnstileSizeMode =
          entry.contentRect.width >= COMPACT_WIDTH_THRESHOLD_PX ? "flexible" : "compact";

        if (
          widgetIdRef.current !== null &&
          renderedSizeRef.current !== null &&
          renderedSizeRef.current !== nextMode &&
          window.turnstile &&
          containerRef.current
        ) {
          try {
            window.turnstile.remove(widgetIdRef.current);
          } catch {
            // Ignore remove errors during resize swap
          }
          widgetIdRef.current = null;
          tokenRef.current = "";
          renderIntoContainer(window.turnstile, containerRef.current, nextMode);
        }
      });

      resizeObserver.observe(container);

      return () => {
        unmountedRef.current = true;
        loadingStartedRef.current = false;
        intersectionObserver.disconnect();
        resizeObserver.disconnect();
        flushWaiters("");
        if (widgetIdRef.current !== null && window.turnstile) {
          try {
            window.turnstile.remove(widgetIdRef.current);
          } catch {
            // Ignore teardown errors
          }
          widgetIdRef.current = null;
        }
        renderedSizeRef.current = null;
        hasErrorRef.current = false;
        tokenRef.current = "";
      };
    }, [ensureMountedWidget, flushWaiters, renderIntoContainer]);

    useImperativeHandle(
      ref,
      () => ({
        enabled: isTurnstileEnabled,
        getToken: () => tokenRef.current,
        triggerLoad: () => {
          if (isTurnstileEnabled) {
            void ensureMountedWidget();
          }
        },
        reset: () => {
          hasErrorRef.current = false;
          tokenRef.current = "";
          if (isTurnstileEnabled && widgetIdRef.current !== null && window.turnstile) {
            try {
              window.turnstile.reset(widgetIdRef.current);
            } catch {
              // Ignore reset errors
            }
          }
        },
        waitForToken: (timeoutMs: number) => {
          if (!isTurnstileEnabled) {
            return Promise.resolve("");
          }
          if (tokenRef.current) {
            return Promise.resolve(tokenRef.current);
          }
          if (hasErrorRef.current) {
            return Promise.resolve("");
          }
          void ensureMountedWidget();

          return new Promise<string>((resolve) => {
            let settled = false;
            const finish = (token: string) => {
              if (settled) return;
              settled = true;
              window.clearTimeout(timerId);
              resolve(token);
            };

            const timerId = window.setTimeout(() => {
              waitersRef.current = waitersRef.current.filter((cb) => cb !== finish);
              finish(tokenRef.current);
            }, timeoutMs);

            waitersRef.current.push(finish);
          });
        },
      }),
      [ensureMountedWidget],
    );

    if (!isTurnstileEnabled) {
      return null;
    }

    const emailHref = `mailto:${fallbackEmail?.trim() || siteConfig.email}`;

    return (
      <div role="group" aria-labelledby={captionId} className="space-y-2">
        <p id={captionId} className="text-xs font-medium tracking-wide text-[var(--text-muted)]">
          Security check
        </p>
        {loadFailed ? (
          <p className="text-xs leading-relaxed text-[var(--text-muted)]">
            Security check could not load. You can still{" "}
            <a
              href={emailHref}
              className="text-[var(--neon)] underline underline-offset-4 hover:text-[var(--text)]"
            >
              email me directly
            </a>
            .
          </p>
        ) : (
          <div
            ref={containerRef}
            className="flex min-h-[65px] w-full max-w-full justify-center overflow-hidden sm:justify-start"
          />
        )}
      </div>
    );
  },
);
