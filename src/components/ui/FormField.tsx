import type { ReactNode } from "react";
import { AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";

export interface FormFieldControlProps {
  id: string;
  "aria-invalid"?: true;
  "aria-describedby"?: string;
}

export interface FormFieldProps {
  id: string;
  label: string;
  required?: boolean;
  error?: string;
  helpText?: string;
  counter?: ReactNode;
  className?: string;
  children: (controlProps: FormFieldControlProps) => ReactNode;
}

/**
 * Accessible form field wrapper pairing a visible label, required indicator,
 * control slot, optional help/counter row, and error message with AlertCircle icon.
 */
export function FormField({
  id,
  label,
  required = false,
  error,
  helpText,
  counter,
  className,
  children,
}: FormFieldProps) {
  const errorId = `${id}-error`;
  const helpId = `${id}-help`;

  const describedByIds: string[] = [];
  if (helpText) describedByIds.push(helpId);
  if (error) describedByIds.push(errorId);

  const controlProps: FormFieldControlProps = {
    id,
    ...(error ? { "aria-invalid": true } : {}),
    ...(describedByIds.length > 0 ? { "aria-describedby": describedByIds.join(" ") } : {}),
  };

  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <div className="flex items-baseline justify-between gap-2">
        <label
          htmlFor={id}
          className="font-mono-tech text-xs font-medium tracking-wider text-[var(--text)] uppercase"
        >
          <span aria-hidden="true" className="mr-1.5 text-[var(--neon)]">
            &gt;
          </span>
          <span>{label}</span>
          {required ? (
            <span className="ml-1.5 text-[11px] font-normal tracking-normal text-[var(--text-muted)] lowercase">
              (required)
            </span>
          ) : null}
        </label>
        {counter ? <div className="shrink-0">{counter}</div> : null}
      </div>

      <div className="contact-field-wrap relative">
        {children(controlProps)}
        <span aria-hidden="true" className="contact-field-scanline" />
      </div>

      <div className="min-h-5">
        {error ? (
          <p
            id={errorId}
            className="flex items-start gap-1.5 text-xs leading-snug text-[var(--danger)]"
          >
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </p>
        ) : helpText ? (
          <p id={helpId} className="text-xs leading-snug text-[var(--text-muted)]">
            {helpText}
          </p>
        ) : null}
      </div>
    </div>
  );
}
