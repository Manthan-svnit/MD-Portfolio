import { Clock, Mail, MapPin } from "lucide-react";
import { CopyButton } from "@/components/ui/CopyButton";
import { LocalTime } from "./LocalTime";

export interface SignalInfoPanelProps {
  location: string;
  timezone: string;
  timezoneLabel: string;
  email: string;
}

function buildMailHref(email: string): string | null {
  const trimmed = email.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) return null;
  return `mailto:${trimmed}`;
}

/**
 * Signal Info glass panel showing location, live local time, and copyable direct email.
 */
export function SignalInfoPanel({
  location,
  timezone,
  timezoneLabel,
  email,
}: SignalInfoPanelProps) {
  const mailHref = buildMailHref(email);

  return (
    <div className="glass hud-corners rounded-[var(--radius-card)] p-4 sm:p-5 lg:p-3">
      <p className="font-mono-tech mb-2.5 text-xs font-semibold tracking-[0.18em] text-[var(--neon)] uppercase lg:mb-1.5">
        <span aria-hidden="true">&gt; </span>
        SIGNAL_INFO
      </p>

      <dl className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:gap-2">
        <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-strong)]/60 p-3 lg:px-2.5 lg:py-1.5">
          <dt className="font-mono-tech flex items-center gap-1.5 text-[11px] leading-tight tracking-wider text-[var(--text-muted)] uppercase">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-[var(--neon)]" aria-hidden="true" />
            <span>LOCATION</span>
          </dt>
          <dd className="mt-1 text-sm leading-tight font-medium text-[var(--text)] lg:mt-0.5 lg:text-[13px]">
            {location}
          </dd>
        </div>

        <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-strong)]/60 p-3 lg:px-2.5 lg:py-1.5">
          <dt className="font-mono-tech flex items-center gap-1.5 text-[11px] leading-tight tracking-wider text-[var(--text-muted)] uppercase">
            <Clock className="h-3.5 w-3.5 shrink-0 text-[var(--neon)]" aria-hidden="true" />
            <span>LOCAL_TIME</span>
          </dt>
          <dd className="font-mono-tech mt-1 text-sm leading-tight font-medium text-[var(--text)] lg:mt-0.5 lg:text-[13px]">
            <LocalTime timezone={timezone} timezoneLabel={timezoneLabel} location={location} />
          </dd>
        </div>
      </dl>

      {mailHref ? (
        <div className="mt-2.5 flex items-center justify-between gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface-strong)]/60 px-3 py-1 lg:mt-2 lg:px-2.5 lg:py-0.5">
          <a
            href={mailHref}
            className="flex min-h-11 min-w-0 flex-1 items-center gap-2.5 text-[var(--text)] transition-colors hover:text-[var(--neon)]"
          >
            <Mail className="h-4 w-4 shrink-0 text-[var(--neon)]" aria-hidden="true" />
            <span className="min-w-0">
              <span className="font-mono-tech block text-[11px] leading-tight tracking-wider text-[var(--text-muted)] uppercase">
                DIRECT_MAIL{" "}
              </span>
              <span className="block text-sm leading-tight font-medium break-all lg:text-[13px]">
                {email}
              </span>
            </span>
          </a>
          <CopyButton text={email} label="Copy email address" announcement="Email copied" />
        </div>
      ) : null}
    </div>
  );
}
