"use client";

import { useEffect, useState } from "react";

export interface LocalTimeProps {
  timezone: string;
  timezoneLabel: string;
  location: string;
  decorativeOnly?: boolean;
}

function formatTimeForZone(date: Date, timeZone: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone,
  }).format(date);
}

/**
 * Hydration-safe live local clock aligned to minute boundaries and paused in hidden tabs.
 */
export function LocalTime({
  timezone,
  timezoneLabel,
  location,
  decorativeOnly = false,
}: LocalTimeProps) {
  const [timeText, setTimeText] = useState<string | null>(null);

  useEffect(() => {
    let timerId: number | null = null;
    let active = true;

    const clearTimer = () => {
      if (timerId !== null) {
        window.clearTimeout(timerId);
        timerId = null;
      }
    };

    const updateAndSchedule = () => {
      if (!active || document.visibilityState === "hidden") {
        return;
      }
      const now = new Date();
      setTimeText(formatTimeForZone(now, timezone));

      const msUntilNextMinute = (60 - now.getSeconds()) * 1000 - now.getMilliseconds() + 50;
      clearTimer();
      timerId = window.setTimeout(updateAndSchedule, Math.max(250, msUntilNextMinute));
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        clearTimer();
      } else {
        updateAndSchedule();
      }
    };

    updateAndSchedule();
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      active = false;
      clearTimer();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [timezone]);

  if (!timeText) {
    return (
      <span className="tabular-nums" aria-hidden={decorativeOnly ? true : undefined}>
        --:-- {timezoneLabel}
      </span>
    );
  }

  const display = `${timeText} ${timezoneLabel}`;
  if (decorativeOnly) {
    return <span className="tabular-nums">{display}</span>;
  }

  return (
    <time
      dateTime={timeText}
      aria-label={`Local time in ${location}: ${display}`}
      className="tabular-nums"
    >
      {display}
    </time>
  );
}
