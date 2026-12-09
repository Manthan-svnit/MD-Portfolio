import { Mail, Phone } from "lucide-react";
import { CopyButton } from "@/components/ui/CopyButton";
import { cn } from "@/lib/utils";

export interface ContactInfoCardProps {
  kind: "phone" | "email";
  label: string;
  value: string;
}

function buildHref(kind: "phone" | "email", value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;

  if (kind === "phone") {
    const sanitized = trimmed.replace(/[^\d+]/g, "");
    if (!sanitized || sanitized === "+") return null;
    return `tel:${sanitized}`;
  }

  if (!trimmed.includes("@")) return null;
  return `mailto:${trimmed}`;
}

/**
 * Contact detail row (Server Component) with glowing icon tile, clickable `tel:` / `mailto:`
 * link, and sibling `CopyButton`.
 */
export function ContactInfoCard({ kind, label, value }: ContactInfoCardProps) {
  const href = buildHref(kind, value);
  if (!href) return null;

  const isEmail = kind === "email";

  return (
    <div className="glass glass-hover hud-corners flex min-h-16 items-center justify-between gap-2.5 p-3 sm:gap-3 sm:p-4">
      <div className="flex min-w-0 items-center gap-2.5 sm:gap-3.5">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--border-strong)] bg-[var(--neon-soft)] text-[var(--neon)] shadow-[var(--glow-sm)] sm:h-11 sm:w-11">
          {isEmail ? (
            <Mail className="h-5 w-5" aria-hidden="true" />
          ) : (
            <Phone className="h-5 w-5" aria-hidden="true" />
          )}
        </div>

        <div className="min-w-0">
          <p className="text-xs text-[var(--text-muted)]">{label}</p>
          <a
            href={href}
            className={cn(
              "mt-0.5 inline-flex min-h-11 items-center text-[13px] font-medium text-[var(--text)] transition-colors hover:text-[var(--neon)] sm:text-base",
              isEmail ? "break-all" : "break-words",
            )}
          >
            {value}
          </a>
        </div>
      </div>

      <CopyButton
        text={value}
        label={isEmail ? "Copy email address" : "Copy phone number"}
        announcement={isEmail ? "Email copied" : "Phone number copied"}
      />
    </div>
  );
}
