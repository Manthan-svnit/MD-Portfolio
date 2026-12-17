import { Clock, Mail, MapPin, Phone } from "lucide-react";
import { CopyButton } from "@/components/ui/CopyButton";
import { LocalTime } from "./LocalTime";

export interface SignalInfoPanelProps {
  location: string;
  timezone: string;
  timezoneLabel: string;
  email: string;
  phone: string;
  showPhone: boolean;
}

function buildTelHref(phone: string): string | null {
  const digits = phone.trim().replace(/[^\d+]/g, "");
  if (!digits || digits === "+") return null;
  return `tel:${digits}`;
}

function buildMailHref(email: string): string | null {
  const trimmed = email.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) return null;
  return `mailto:${trimmed}`;
}

/**
 * Signal Info glass panel showing location, live local time, and copyable direct links.
 */
export function SignalInfoPanel({
  location,
  timezone,
  timezoneLabel,
  email,
  phone,
  showPhone,
}: SignalInfoPanelProps) {
  const mailHref = buildMailHref(email);
  const telHref = showPhone ? buildTelHref(phone) : null;

  return (
    <div className="glass hud-corners rounded-[var(--radius-card)] p-4 sm:p-5">
      <p className="font-mono-tech mb-3 text-xs font-semibold tracking-[0.18em] text-[var(--neon)] uppercase">
        <span aria-hidden="true">&gt; </span>
        SIGNAL_INFO
      </p>

      <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
        <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-strong)]/60 p-3">
          <dt className="font-mono-tech flex items-center gap-2 text-[11px] tracking-wider text-[var(--text-muted)] uppercase">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-[var(--neon)]" aria-hidden="true" />
            <span>LOCATION</span>
          </dt>
          <dd className="mt-1.5 text-sm font-medium text-[var(--text)]">{location}</dd>
        </div>

        <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-strong)]/60 p-3">
          <dt className="font-mono-tech flex items-center gap-2 text-[11px] tracking-wider text-[var(--text-muted)] uppercase">
            <Clock className="h-3.5 w-3.5 shrink-0 text-[var(--neon)]" aria-hidden="true" />
            <span>LOCAL_TIME</span>
          </dt>
          <dd className="font-mono-tech mt-1.5 text-sm font-medium text-[var(--text)]">
            <LocalTime timezone={timezone} timezoneLabel={timezoneLabel} location={location} />
          </dd>
        </div>
      </dl>

      <div className="mt-3 space-y-2.5">
        {mailHref ? (
          <div className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface-strong)]/60 px-3 py-1.5">
            <div className="flex min-w-0 items-center gap-2.5">
              <Mail className="h-4 w-4 shrink-0 text-[var(--neon)]" aria-hidden="true" />
              <div className="min-w-0">
                <p className="font-mono-tech text-[11px] tracking-wider text-[var(--text-muted)] uppercase">
                  DIRECT_MAIL
                </p>
                <a
                  href={mailHref}
                  aria-label={`Email Manthan directly at ${email}`}
                  className="inline-flex min-h-11 items-center text-sm font-medium break-all text-[var(--text)] transition-colors hover:text-[var(--neon)]"
                >
                  {email}
                </a>
              </div>
            </div>
            <CopyButton text={email} label="Copy email address" announcement="Email copied" />
          </div>
        ) : null}

        {telHref ? (
          <div className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface-strong)]/60 px-3 py-1.5">
            <div className="flex min-w-0 items-center gap-2.5">
              <Phone className="h-4 w-4 shrink-0 text-[var(--neon)]" aria-hidden="true" />
              <div className="min-w-0">
                <p className="font-mono-tech text-[11px] tracking-wider text-[var(--text-muted)] uppercase">
                  VOICE_LINE
                </p>
                <a
                  href={telHref}
                  aria-label={`Call Manthan at ${phone}`}
                  className="inline-flex min-h-11 items-center text-sm font-medium text-[var(--text)] transition-colors hover:text-[var(--neon)]"
                >
                  {phone}
                </a>
              </div>
            </div>
            <CopyButton text={phone} label="Copy phone number" announcement="Phone number copied" />
          </div>
        ) : null}
      </div>
    </div>
  );
}
