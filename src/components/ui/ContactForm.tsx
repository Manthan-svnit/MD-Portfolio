"use client";

import { useCallback, useEffect, useReducer, useRef, useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, Send } from "lucide-react";
import { TopicChips } from "@/components/contact/TopicChips";
import { FormField } from "@/components/ui/FormField";
import { NeonButton } from "@/components/ui/NeonButton";
import {
  isTurnstileEnabled,
  TurnstileWidget,
  type TurnstileWidgetHandle,
} from "@/components/ui/TurnstileWidget";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { submitContact } from "@/lib/contactClient";
import { cn } from "@/lib/utils";
import { CONTACT_LIMITS, validateContact, type ContactFieldName } from "@/lib/validation";
import type { ContactFormStatus, ContactTopic } from "@/types";

type FormStatus = "idle" | "verifying" | "submitting" | "success" | "error" | "rate_limited";
type ErrorKind = "disabled" | "server" | "network" | "captcha" | null;

interface FormValues {
  name: string;
  email: string;
  message: string;
  website: string;
}

interface FormState {
  status: FormStatus;
  values: FormValues;
  touched: Record<ContactFieldName, boolean>;
  errors: Partial<Record<ContactFieldName, string>>;
  errorKind: ErrorKind;
  retryRemaining: number;
  statusAnnouncement: string;
}

type FormAction =
  | { type: "CHANGE_FIELD"; field: keyof FormValues; value: string; error?: string }
  | { type: "BLUR_FIELD"; field: ContactFieldName; error?: string }
  | {
      type: "VALIDATION_FAILED";
      errors: Partial<Record<ContactFieldName, string>>;
      announcement: string;
    }
  | { type: "VERIFY_START" }
  | { type: "SUBMIT_START" }
  | { type: "SUBMIT_SUCCESS" }
  | {
      type: "SUBMIT_SERVER_VALIDATION";
      errors: Partial<Record<ContactFieldName, string>>;
      announcement: string;
    }
  | { type: "SUBMIT_RATE_LIMITED"; retryAfterSeconds: number }
  | { type: "SUBMIT_ERROR"; kind: Exclude<ErrorKind, null> }
  | { type: "TICK_COUNTDOWN" }
  | { type: "RESET_FORM" };

const INITIAL_VALUES: FormValues = {
  name: "",
  email: "",
  message: "",
  website: "",
};

const INITIAL_TOUCHED: Record<ContactFieldName, boolean> = {
  name: false,
  email: false,
  message: false,
};

const INITIAL_STATE: FormState = {
  status: "idle",
  values: INITIAL_VALUES,
  touched: INITIAL_TOUCHED,
  errors: {},
  errorKind: null,
  retryRemaining: 0,
  statusAnnouncement: "",
};

function reducer(state: FormState, action: FormAction): FormState {
  switch (action.type) {
    case "CHANGE_FIELD": {
      const nextErrors = { ...state.errors };
      if (action.field !== "website") {
        if (action.error) {
          nextErrors[action.field] = action.error;
        } else {
          delete nextErrors[action.field];
        }
      }
      return {
        ...state,
        status: state.status === "error" ? "idle" : state.status,
        errorKind: state.status === "error" ? null : state.errorKind,
        values: { ...state.values, [action.field]: action.value },
        errors: nextErrors,
      };
    }
    case "BLUR_FIELD": {
      const nextErrors = { ...state.errors };
      if (action.error) {
        nextErrors[action.field] = action.error;
      } else {
        delete nextErrors[action.field];
      }
      return {
        ...state,
        touched: { ...state.touched, [action.field]: true },
        errors: nextErrors,
      };
    }
    case "VALIDATION_FAILED":
      return {
        ...state,
        status: "idle",
        touched: { name: true, email: true, message: true },
        errors: action.errors,
        statusAnnouncement: action.announcement,
      };
    case "VERIFY_START":
      return {
        ...state,
        status: "verifying",
        errorKind: null,
        statusAnnouncement: "Verifying submission",
      };
    case "SUBMIT_START":
      return {
        ...state,
        status: "submitting",
        errorKind: null,
        statusAnnouncement: "Sending message",
      };
    case "SUBMIT_SUCCESS":
      return {
        ...INITIAL_STATE,
        status: "success",
        statusAnnouncement: "Message sent",
      };
    case "SUBMIT_SERVER_VALIDATION":
      return {
        ...state,
        status: "idle",
        touched: { name: true, email: true, message: true },
        errors: action.errors,
        statusAnnouncement: action.announcement,
      };
    case "SUBMIT_RATE_LIMITED":
      return {
        ...state,
        status: "rate_limited",
        errorKind: null,
        retryRemaining: action.retryAfterSeconds,
        statusAnnouncement: "Too many requests. Please wait before trying again.",
      };
    case "SUBMIT_ERROR":
      return {
        ...state,
        status: "error",
        errorKind: action.kind,
        statusAnnouncement: "Unable to send message.",
      };
    case "TICK_COUNTDOWN": {
      const next = state.retryRemaining - 1;
      if (next <= 0) {
        return {
          ...state,
          status: "idle",
          retryRemaining: 0,
          statusAnnouncement: "",
        };
      }
      return { ...state, retryRemaining: next };
    }
    case "RESET_FORM":
      return INITIAL_STATE;
  }
}

function formatCountdown(seconds: number): string {
  const safe = Math.max(0, seconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export interface ContactFormProps {
  contactEmail: string;
  topics?: readonly ContactTopic[];
  onStatusChange?: (status: ContactFormStatus) => void;
  onStrengthChange?: (strength: 0 | 1 | 2 | 3 | 4) => void;
}

/**
 * Contact form with shared Zod validation, focus management, honeypot trap,
 * countdown rate-limit UI, and animated confirmation view.
 */
export function ContactForm({
  contactEmail,
  topics,
  onStatusChange,
  onStrengthChange,
}: ContactFormProps) {
  const reducedMotion = useReducedMotion();
  const [state, dispatch] = useReducer(reducer, INITIAL_STATE);
  const [hasCaptchaToken, setHasCaptchaToken] = useState(false);
  const prevStatusRef = useRef<FormStatus | null>(null);
  const prevStrengthRef = useRef<number | null>(null);

  const nameRef = useRef<HTMLInputElement | null>(null);
  const emailRef = useRef<HTMLInputElement | null>(null);
  const messageRef = useRef<HTMLTextAreaElement | null>(null);
  const successHeadingRef = useRef<HTMLHeadingElement | null>(null);
  const turnstileRef = useRef<TurnstileWidgetHandle | null>(null);
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const resizeObserverRef = useRef<ResizeObserver | null>(null);
  const lastFormHeightRef = useRef(0);

  const firstFocusTimeRef = useRef<number | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const submittingGuardRef = useRef(false);
  const shouldFocusNameOnMountRef = useRef(false);
  const mountedRef = useRef(true);

  const updateFormHeight = useCallback((height: number) => {
    if (height <= 0) return;
    if (Math.abs(height - lastFormHeightRef.current) > 2) {
      lastFormHeightRef.current = height;
      wrapperRef.current?.style.setProperty("--form-h", `${height}px`);
    }
  }, []);

  const setFormRef = useCallback(
    (node: HTMLFormElement | null) => {
      resizeObserverRef.current?.disconnect();
      resizeObserverRef.current = null;
      if (!node) return;
      updateFormHeight(node.getBoundingClientRect().height);
      if (typeof ResizeObserver === "undefined") return;
      const ro = new ResizeObserver((entries) => {
        const entry = entries[entries.length - 1];
        const nextHeight =
          entry?.borderBoxSize?.[0]?.blockSize ??
          entry?.contentRect.height ??
          node.getBoundingClientRect().height;
        updateFormHeight(nextHeight);
      });
      ro.observe(node);
      resizeObserverRef.current = ro;
    },
    [updateFormHeight],
  );

  const setNameRef = useCallback((node: HTMLInputElement | null) => {
    nameRef.current = node;
    if (node && shouldFocusNameOnMountRef.current) {
      window.requestAnimationFrame(() => {
        shouldFocusNameOnMountRef.current = false;
        node.focus();
      });
    }
  }, []);

  const setSuccessHeadingRef = useCallback((node: HTMLHeadingElement | null) => {
    successHeadingRef.current = node;
    if (node) {
      window.requestAnimationFrame(() => {
        node.focus();
      });
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      abortControllerRef.current?.abort();
      resizeObserverRef.current?.disconnect();
      resizeObserverRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (state.status !== "rate_limited") return;
    const interval = window.setInterval(() => {
      dispatch({ type: "TICK_COUNTDOWN" });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [state.status]);

  useEffect(() => {
    if (!isTurnstileEnabled || state.status === "success") {
      return undefined;
    }

    let isInView = true;
    let timer: number | undefined;

    const checkToken = () => {
      const present = Boolean(turnstileRef.current?.getToken());
      setHasCaptchaToken((prev) => (prev === present ? prev : present));
    };

    const syncPolling = () => {
      const shouldPoll = isInView && document.visibilityState !== "hidden";
      if (shouldPoll) {
        checkToken();
        if (timer === undefined) {
          timer = window.setInterval(checkToken, 500);
        }
      } else if (timer !== undefined) {
        window.clearInterval(timer);
        timer = undefined;
      }
    };

    let intersectionObserver: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== "undefined" && wrapperRef.current) {
      intersectionObserver = new IntersectionObserver(
        (entries) => {
          const latest = entries[entries.length - 1];
          isInView = latest?.isIntersecting ?? true;
          syncPolling();
        },
        { threshold: 0.01 },
      );
      intersectionObserver.observe(wrapperRef.current);
    }

    syncPolling();
    document.addEventListener("visibilitychange", syncPolling);

    return () => {
      if (timer !== undefined) {
        window.clearInterval(timer);
      }
      intersectionObserver?.disconnect();
      document.removeEventListener("visibilitychange", syncPolling);
    };
  }, [state.status]);

  useEffect(() => {
    if (prevStatusRef.current !== state.status) {
      prevStatusRef.current = state.status;
      onStatusChange?.(state.status);
    }
  }, [state.status, onStatusChange]);

  const focusFirstInvalid = (errors: Partial<Record<ContactFieldName, string>>) => {
    if (errors.name) {
      nameRef.current?.focus();
    } else if (errors.email) {
      emailRef.current?.focus();
    } else if (errors.message) {
      messageRef.current?.focus();
    }
  };

  const recordFirstFocus = () => {
    if (firstFocusTimeRef.current === null) {
      firstFocusTimeRef.current = performance.now();
    }
  };

  const validateSingleField = (field: ContactFieldName, candidateValues: FormValues) => {
    const result = validateContact({
      name: candidateValues.name,
      email: candidateValues.email,
      message: candidateValues.message,
      website: "",
    });
    return result.ok ? undefined : result.errors[field];
  };

  const handleFieldChange = (field: keyof FormValues, value: string) => {
    const nextValues = { ...state.values, [field]: value };
    let error: string | undefined;
    if (field !== "website" && state.errors[field]) {
      error = validateSingleField(field, nextValues);
    }
    dispatch({ type: "CHANGE_FIELD", field, value, error });
  };

  const handleFieldBlur = (field: ContactFieldName) => {
    const error = validateSingleField(field, state.values);
    dispatch({ type: "BLUR_FIELD", field, error });
  };

  const isNameValid =
    state.values.name.trim().length > 0 && !validateSingleField("name", state.values);
  const isEmailValid =
    state.values.email.trim().length > 0 && !validateSingleField("email", state.values);
  const isMessageValid =
    state.values.message.trim().length > 0 && !validateSingleField("message", state.values);
  const isSecuritySatisfied = isTurnstileEnabled
    ? state.status !== "success" && hasCaptchaToken
    : isNameValid && isEmailValid && isMessageValid;

  const computedStrength = ((isNameValid ? 1 : 0) +
    (isEmailValid ? 1 : 0) +
    (isMessageValid ? 1 : 0) +
    (isSecuritySatisfied ? 1 : 0)) as 0 | 1 | 2 | 3 | 4;

  useEffect(() => {
    if (prevStrengthRef.current !== computedStrength) {
      prevStrengthRef.current = computedStrength;
      onStrengthChange?.(computedStrength);
    }
  }, [computedStrength, onStrengthChange]);

  const handleSelectTopic = (starter: string) => {
    const current = state.values.message;
    let nextValue = current;

    if (!current.trim()) {
      nextValue = starter.slice(0, CONTACT_LIMITS.messageMax);
    } else {
      const alreadyHasStarter = topics?.some((topic) =>
        current.startsWith(topic.starter.trimEnd()),
      );
      if (!alreadyHasStarter) {
        const joined = current.endsWith("\n") ? `${current}${starter}` : `${current}\n${starter}`;
        nextValue = joined.slice(0, CONTACT_LIMITS.messageMax);
      }
    }

    if (nextValue !== current) {
      handleFieldChange("message", nextValue);
    }

    window.requestAnimationFrame(() => {
      const el = messageRef.current;
      if (el) {
        el.focus();
        el.setSelectionRange(nextValue.length, nextValue.length);
      }
    });
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (
      submittingGuardRef.current ||
      state.status === "verifying" ||
      state.status === "submitting" ||
      state.status === "rate_limited"
    ) {
      return;
    }

    // Honeypot filled: fake success with zero network request
    if (state.values.website.length > 0) {
      firstFocusTimeRef.current = null;
      dispatch({ type: "SUBMIT_SUCCESS" });
      return;
    }

    const validation = validateContact({
      name: state.values.name,
      email: state.values.email,
      message: state.values.message,
      website: "",
    });

    if (!validation.ok) {
      const count = Object.keys(validation.errors).length;
      const announcement = `Please fix ${count} ${count === 1 ? "field" : "fields"}`;
      dispatch({ type: "VALIDATION_FAILED", errors: validation.errors, announcement });
      window.requestAnimationFrame(() => focusFirstInvalid(validation.errors));
      return;
    }

    submittingGuardRef.current = true;

    const elapsedMs =
      firstFocusTimeRef.current !== null
        ? Math.max(0, Math.round(performance.now() - firstFocusTimeRef.current))
        : 0;

    let controller: AbortController | null = null;
    let timeoutId: number | undefined;

    try {
      let captchaToken = turnstileRef.current?.getToken() ?? "";
      if (turnstileRef.current?.enabled && !captchaToken) {
        dispatch({ type: "VERIFY_START" });
        captchaToken = await turnstileRef.current.waitForToken(8_000);
        if (!mountedRef.current) return;
      }

      dispatch({ type: "SUBMIT_START" });

      abortControllerRef.current?.abort();
      controller = new AbortController();
      abortControllerRef.current = controller;
      timeoutId = window.setTimeout(() => {
        controller?.abort();
      }, 15_000);

      const result = await submitContact(
        {
          ...validation.data,
          website: "",
          elapsedMs,
          ...(captchaToken ? { captchaToken } : {}),
        },
        controller.signal,
      );

      if (!mountedRef.current) return;

      if (result.kind === "success") {
        firstFocusTimeRef.current = null;
        dispatch({ type: "SUBMIT_SUCCESS" });
      } else if (result.kind === "validation") {
        const count = Object.keys(result.errors).length || 1;
        dispatch({
          type: "SUBMIT_SERVER_VALIDATION",
          errors: result.errors,
          announcement: `Please fix ${count} ${count === 1 ? "field" : "fields"}`,
        });
        window.requestAnimationFrame(() => focusFirstInvalid(result.errors));
      } else if (result.kind === "rate_limited") {
        dispatch({
          type: "SUBMIT_RATE_LIMITED",
          retryAfterSeconds: result.retryAfterSeconds,
        });
      } else {
        dispatch({ type: "SUBMIT_ERROR", kind: result.kind });
      }
    } finally {
      if (timeoutId !== undefined) {
        window.clearTimeout(timeoutId);
      }
      turnstileRef.current?.reset();
      if (mountedRef.current) {
        setHasCaptchaToken(false);
      }
      submittingGuardRef.current = false;
    }
  };

  const handleReset = () => {
    firstFocusTimeRef.current = null;
    shouldFocusNameOnMountRef.current = true;
    setHasCaptchaToken(false);
    dispatch({ type: "RESET_FORM" });
  };

  const messageLength = state.values.message.length;
  const isOverLimit = messageLength > CONTACT_LIMITS.messageMax;
  const isNearLimit = messageLength >= CONTACT_LIMITS.messageMax - 100;

  const formView = (
    <form
      ref={setFormRef}
      method="post"
      action="/api/contact"
      noValidate
      onSubmit={handleSubmit}
      onFocusCapture={() => turnstileRef.current?.triggerLoad()}
      onMouseEnter={() => turnstileRef.current?.triggerLoad()}
      className="flex flex-col gap-3"
    >
      <div role="status" aria-live="polite" className="sr-only">
        {state.statusAnnouncement}
      </div>

      <div className="flex flex-col gap-3">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <FormField
            id="contact-name"
            label="Name"
            required
            error={state.touched.name ? state.errors.name : undefined}
          >
            {(controlProps) => (
              <input
                {...controlProps}
                ref={setNameRef}
                type="text"
                name="name"
                autoComplete="name"
                maxLength={CONTACT_LIMITS.nameMax}
                autoCapitalize="words"
                spellCheck={false}
                placeholder="Enter your name"
                value={state.values.name}
                onFocus={recordFirstFocus}
                onChange={(e) => handleFieldChange("name", e.target.value)}
                onBlur={() => handleFieldBlur("name")}
                className="field"
              />
            )}
          </FormField>

          <FormField
            id="contact-email"
            label="Email"
            required
            error={state.touched.email ? state.errors.email : undefined}
          >
            {(controlProps) => (
              <input
                {...controlProps}
                ref={emailRef}
                type="email"
                name="email"
                autoComplete="email"
                inputMode="email"
                autoCapitalize="none"
                autoCorrect="off"
                maxLength={CONTACT_LIMITS.emailMax}
                spellCheck={false}
                placeholder="Enter your email"
                value={state.values.email}
                onFocus={recordFirstFocus}
                onChange={(e) => handleFieldChange("email", e.target.value)}
                onBlur={() => handleFieldBlur("email")}
                className="field"
              />
            )}
          </FormField>
        </div>

        {topics && topics.length > 0 ? (
          <TopicChips
            topics={topics}
            onSelectTopic={handleSelectTopic}
            disabled={
              state.status === "verifying" ||
              state.status === "submitting" ||
              state.status === "rate_limited"
            }
          />
        ) : null}

        <FormField
          id="contact-message"
          label="Message"
          required
          error={state.touched.message ? state.errors.message : undefined}
          helpText={isNearLimit ? "Approaching 2000 character limit." : undefined}
          counter={
            <span
              aria-hidden="true"
              className={cn(
                "text-xs tabular-nums",
                isOverLimit ? "text-[var(--danger)]" : "text-[var(--text-muted)]",
              )}
            >
              {messageLength} / {CONTACT_LIMITS.messageMax}
            </span>
          }
        >
          {(controlProps) => (
            <textarea
              {...controlProps}
              ref={messageRef}
              name="message"
              maxLength={CONTACT_LIMITS.messageMax}
              rows={4}
              autoComplete="off"
              placeholder="Enter your message"
              value={state.values.message}
              onFocus={recordFirstFocus}
              onChange={(e) => handleFieldChange("message", e.target.value)}
              onBlur={() => handleFieldBlur("message")}
              className="field max-h-[20rem] min-h-[6.5rem] resize-y"
            />
          )}
        </FormField>

        {/* Honeypot field: hidden off-screen and inert from assistive tech & keyboard */}
        <div aria-hidden="true" inert className="sr-only">
          <label htmlFor="contact-website">Leave this field empty</label>
          <input
            id="contact-website"
            name="website"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={state.values.website}
            onChange={(e) => handleFieldChange("website", e.target.value)}
          />
        </div>

        {state.status === "rate_limited" ? (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-[var(--danger)]/50 bg-[var(--danger-soft)] p-3 text-sm text-[var(--text)]"
          >
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0 text-[var(--danger)]"
              aria-hidden="true"
            />
            <p>
              <span
                aria-hidden="true"
                className="font-mono-tech mr-1.5 text-xs text-[var(--danger)]"
              >
                ERR&gt;
              </span>
              You&apos;ve sent a few messages already. Please try again in{" "}
              <span className="font-mono font-semibold text-[var(--neon)] tabular-nums">
                {formatCountdown(state.retryRemaining)}
              </span>
              .
            </p>
          </div>
        ) : state.status === "error" ? (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-[var(--danger)]/50 bg-[var(--danger-soft)] p-3 text-sm text-[var(--text)]"
          >
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0 text-[var(--danger)]"
              aria-hidden="true"
            />
            <div>
              {state.errorKind === "captcha" ? (
                <p>
                  <span
                    aria-hidden="true"
                    className="font-mono-tech mr-1.5 text-xs text-[var(--danger)]"
                  >
                    ERR&gt;
                  </span>
                  We couldn&apos;t verify you&apos;re human. Please try again, or email me directly
                  at{" "}
                  <a
                    href={`mailto:${contactEmail}`}
                    className="font-medium text-[var(--neon)] underline underline-offset-2"
                  >
                    {contactEmail}
                  </a>
                </p>
              ) : (
                <p>
                  <span
                    aria-hidden="true"
                    className="font-mono-tech mr-1.5 text-xs text-[var(--danger)]"
                  >
                    ERR&gt;
                  </span>
                  Sorry, your message couldn&apos;t be sent. Please try again, or email me directly
                  at{" "}
                  <a
                    href={`mailto:${contactEmail}`}
                    className="font-medium text-[var(--neon)] underline underline-offset-2"
                  >
                    {contactEmail}
                  </a>
                </p>
              )}
              {process.env.NODE_ENV === "development" && state.errorKind === "disabled" ? (
                <p className="mt-1 text-xs text-[var(--text-muted)]">
                  Dev note: the contact API is not configured (check .env.local).
                </p>
              ) : null}
            </div>
          </div>
        ) : null}

        <div
          data-has-turnstile={isTurnstileEnabled ? "true" : "false"}
          className="contact-submit-row flex flex-col gap-3"
        >
          {isTurnstileEnabled ? (
            <div className="contact-turnstile-slot min-w-0">
              <TurnstileWidget ref={turnstileRef} fallbackEmail={contactEmail} />
            </div>
          ) : null}

          <div className="contact-submit-wrap relative overflow-hidden rounded-xl">
            <NeonButton
              type="submit"
              variant="primary"
              size="lg"
              loading={state.status === "verifying" || state.status === "submitting"}
              disabled={state.status === "rate_limited"}
              iconRight={
                state.status === "verifying" || state.status === "submitting" ? undefined : (
                  <Send className="h-4 w-4" />
                )
              }
              className={cn("w-full", isTurnstileEnabled && "contact-submit-btn")}
            >
              {state.status === "verifying"
                ? "Verifying…"
                : state.status === "submitting"
                  ? "Sending…"
                  : "Send Message"}
            </NeonButton>
            {state.status === "verifying" || state.status === "submitting" ? (
              <span aria-hidden="true" className="contact-submit-sweep pointer-events-none" />
            ) : null}
          </div>
        </div>
      </div>
    </form>
  );

  const successView = (
    <div
      style={{ minHeight: "var(--form-h, auto)" }}
      className="flex flex-col items-center justify-center gap-4 py-6 text-center"
    >
      <div className="relative flex h-24 w-24 items-center justify-center">
        <span
          aria-hidden="true"
          className="contact-success-ring-outer absolute inset-0 rounded-full border border-[var(--success)]/30"
        />
        <span
          aria-hidden="true"
          className="contact-success-ring-inner absolute inset-2.5 rounded-full border border-[var(--success)]/45"
        />
        <div
          className="relative flex h-14 w-14 items-center justify-center rounded-full border border-[var(--success)]/50 bg-[var(--success-soft)]"
          style={{ boxShadow: "0 0 22px var(--success-soft)" }}
        >
          <svg
            viewBox="0 0 52 52"
            className="h-9 w-9 text-[var(--success)]"
            fill="none"
            aria-hidden="true"
          >
            {reducedMotion ? (
              <>
                <circle cx="26" cy="26" r="22" stroke="currentColor" strokeWidth="3" />
                <path
                  d="M15 27 L23 35 L38 18"
                  stroke="currentColor"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </>
            ) : (
              <>
                <motion.circle
                  cx="26"
                  cy="26"
                  r="22"
                  stroke="currentColor"
                  strokeWidth="3"
                  initial={{ pathLength: 0, opacity: 0 }}
                  animate={{ pathLength: 1, opacity: 1 }}
                  transition={{ duration: 0.45, ease: "easeOut" }}
                />
                <motion.path
                  d="M15 27 L23 35 L38 18"
                  stroke="currentColor"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  initial={{ pathLength: 0, opacity: 0 }}
                  animate={{ pathLength: 1, opacity: 1 }}
                  transition={{ duration: 0.35, delay: 0.25, ease: "easeOut" }}
                />
              </>
            )}
          </svg>
        </div>
      </div>

      <p
        aria-hidden="true"
        className="font-mono-tech text-xs tracking-[0.2em] text-[var(--success)] uppercase"
      >
        TRANSMISSION RECEIVED
      </p>

      <h3
        ref={setSuccessHeadingRef}
        tabIndex={-1}
        className="font-display text-2xl font-bold text-[var(--text)] focus:outline-none"
      >
        Message sent
      </h3>

      <p className="max-w-md text-sm leading-relaxed text-[var(--text-muted)] sm:text-base">
        Thanks for reaching out. I&apos;ll get back to you soon.
      </p>

      <NeonButton variant="ghost" size="md" onClick={handleReset} className="mt-2">
        Send another message
      </NeonButton>
    </div>
  );

  return (
    <div ref={wrapperRef} className="contact-form-shell">
      {reducedMotion ? (
        state.status === "success" ? (
          successView
        ) : (
          formView
        )
      ) : (
        <AnimatePresence mode="wait">
          {state.status === "success" ? (
            <motion.div
              key="contact-success"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25, ease: "easeOut" }}
            >
              {successView}
            </motion.div>
          ) : (
            <motion.div
              key="contact-form"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25, ease: "easeOut" }}
            >
              {formView}
            </motion.div>
          )}
        </AnimatePresence>
      )}
    </div>
  );
}
