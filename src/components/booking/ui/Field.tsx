import { AlertTriangle } from "lucide-react";
import type { ReactNode } from "react";

export const labelClass =
  "mb-1.5 block font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-700";

export const hintClass = "mt-1.5 block text-xs leading-relaxed text-slate-500";

const INPUT_BASE =
  "w-full rounded-xl border bg-white px-4 py-3 text-sm text-ink-950 shadow-sm transition-all duration-200 placeholder:text-slate-400 focus:outline-none focus:ring-4";

export function inputClass(hasError: boolean): string {
  return hasError
    ? `${INPUT_BASE} border-red-500 focus:border-red-600 focus:ring-red-500/15`
    : `${INPUT_BASE} border-slate-300 hover:border-slate-400 focus:border-brand-500 focus:ring-brand-500/15`;
}

interface FieldErrorProps {
  id: string;
  message?: string;
  className?: string;
}

export function FieldError({ id, message, className }: FieldErrorProps) {
  if (!message) return null;

  return (
    <p
      id={id}
      className={`mt-1.5 flex items-start gap-1.5 text-xs font-medium leading-relaxed text-red-700 ${
        className ?? ""
      }`}
    >
      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
      <span>{message}</span>
    </p>
  );
}

interface FieldLabelProps {
  htmlFor: string;
  children: ReactNode;
  optional?: boolean;
  required?: boolean;
  className?: string;
}

export function FieldLabel({
  htmlFor,
  children,
  optional = false,
  required = false,
  className,
}: FieldLabelProps) {
  return (
    <div className={`mb-1.5 flex items-baseline justify-between gap-2 ${className ?? ""}`}>
      <label htmlFor={htmlFor} className={`${labelClass} mb-0`}>
        {children}
        {required ? (
          <span className="ml-1 text-brand-600" aria-hidden="true">
            *
          </span>
        ) : null}
      </label>
      {optional ? (
        <span className="font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-slate-400">
          Optional
        </span>
      ) : null}
    </div>
  );
}
