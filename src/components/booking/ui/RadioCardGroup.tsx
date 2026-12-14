"use client";

import { Check } from "lucide-react";
import {
  useRef,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from "react";

import { FieldError } from "@/components/booking/ui/Field";
import { BookingIcon } from "@/components/booking/ui/icons";
import type { BookingIconName } from "@/lib/constants/booking-options";

export interface RadioCardOption<T extends string> {
  value: T;
  title: string;
  description?: ReactNode;
  icon?: BookingIconName;
  badge?: string;
  badgeTone?: "default" | "danger" | "warning" | "success";
  disabled?: boolean;
  disabledReason?: string;
}

interface RadioCardGroupProps<T extends string> {
  name: string;
  label: string;
  value: T | undefined;
  onChange: (value: T) => void;
  options: readonly RadioCardOption<T>[];
  columns?: 1 | 2 | 3;
  density?: "default" | "compact";
  error?: string;
  className?: string;
}

const BADGE_CLASSES: Readonly<Record<NonNullable<RadioCardOption<string>["badgeTone"]>, string>> = {
  default: "bg-slate-100 text-slate-700 ring-slate-200",
  danger: "bg-red-100 text-red-800 ring-red-200",
  warning: "bg-amber-100 text-amber-800 ring-amber-200",
  success: "bg-emerald-100 text-emerald-800 ring-emerald-200",
};

const COLUMN_CLASSES = {
  1: "",
  2: "sm:grid-cols-2",
  3: "sm:grid-cols-3",
} as const;

export function RadioCardGroup<T extends string>({
  name,
  label,
  value,
  onChange,
  options,
  columns = 2,
  density = "default",
  error,
  className,
}: RadioCardGroupProps<T>) {
  const buttonRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const errorId = `${name}-error`;
  const selectedIndex = options.findIndex((option) => option.value === value);
  const firstEnabledIndex = options.findIndex((option) => !option.disabled);
  const tabbableIndex = selectedIndex >= 0 ? selectedIndex : firstEnabledIndex;

  function handleKeyDown(event: ReactKeyboardEvent<HTMLButtonElement>, index: number) {
    const navigationKeys = ["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp", "Home", "End"];
    if (!navigationKeys.includes(event.key)) return;

    event.preventDefault();

    const enabled = options
      .map((option, optionIndex) => ({ option, optionIndex }))
      .filter((entry) => !entry.option.disabled);

    if (enabled.length === 0) return;

    const currentPosition = enabled.findIndex((entry) => entry.optionIndex === index);
    let nextPosition = currentPosition;

    switch (event.key) {
      case "ArrowRight":
      case "ArrowDown":
        nextPosition = (currentPosition + 1) % enabled.length;
        break;
      case "ArrowLeft":
      case "ArrowUp":
        nextPosition = (currentPosition - 1 + enabled.length) % enabled.length;
        break;
      case "Home":
        nextPosition = 0;
        break;
      case "End":
        nextPosition = enabled.length - 1;
        break;
      default:
        return;
    }

    const next = enabled[nextPosition];
    if (!next) return;

    onChange(next.option.value);
    buttonRefs.current[next.optionIndex]?.focus();
  }

  return (
    <div className={className}>
      <div
        role="radiogroup"
        aria-label={label}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        className={`grid gap-3 ${COLUMN_CLASSES[columns]}`}
      >
        {options.map((option, index) => {
          const selected = option.value === value;
          const disabled = option.disabled === true;
          const badgeTone = option.badgeTone ?? "default";

          return (
            <button
              key={option.value}
              ref={(node) => {
                buttonRefs.current[index] = node;
              }}
              type="button"
              role="radio"
              aria-checked={selected}
              aria-describedby={error ? errorId : undefined}
              aria-label={option.title}
              tabIndex={disabled ? -1 : index === tabbableIndex ? 0 : -1}
              disabled={disabled}
              onClick={() => {
                if (!disabled) onChange(option.value);
              }}
              onKeyDown={(event) => handleKeyDown(event, index)}
              className={`group relative h-full w-full rounded-2xl border-2 text-left transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2 ${
                density === "compact" ? "p-3.5" : "p-4"
              } ${
                selected
                  ? "border-brand-600 bg-brand-50/70 shadow-sm shadow-brand-900/5"
                  : "border-slate-200 bg-white hover:border-brand-300 hover:bg-slate-50"
              } ${disabled ? "cursor-not-allowed opacity-55 hover:border-slate-200 hover:bg-white" : "cursor-pointer"}`}
            >
              <span className="flex items-start gap-3">
                {option.icon ? (
                  <span
                    aria-hidden="true"
                    className={`flex shrink-0 items-center justify-center rounded-xl transition-colors duration-200 ${
                      density === "compact" ? "h-8 w-8" : "h-10 w-10"
                    } ${
                      selected
                        ? "bg-brand-600 text-white shadow-sm shadow-brand-900/20"
                        : "bg-slate-100 text-ink-700 group-hover:bg-slate-200"
                    }`}
                  >
                    <BookingIcon
                      name={option.icon}
                      className={density === "compact" ? "h-4 w-4" : "h-5 w-5"}
                    />
                  </span>
                ) : null}

                <span className="min-w-0 flex-1">
                  <span
                    className={`block font-semibold leading-snug tracking-tight text-ink-950 ${
                      density === "compact" ? "text-sm" : "text-sm sm:text-[15px]"
                    }`}
                  >
                    {option.title}
                  </span>

                  {option.description ? (
                    <span
                      className={`mt-1 block leading-relaxed text-slate-600 ${
                        density === "compact" ? "text-xs" : "text-xs sm:text-[13px]"
                      }`}
                    >
                      {option.description}
                    </span>
                  ) : null}

                  {option.badge ? (
                    <span
                      className={`mt-2 inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] ring-1 ring-inset ${
                        BADGE_CLASSES[badgeTone]
                      }`}
                    >
                      {option.badge}
                    </span>
                  ) : null}

                  {disabled && option.disabledReason ? (
                    <span className="mt-1.5 block text-[11px] font-medium text-slate-500">
                      {option.disabledReason}
                    </span>
                  ) : null}
                </span>

                <span
                  aria-hidden="true"
                  className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition-colors duration-200 ${
                    selected
                      ? "border-brand-600 bg-brand-600 text-white"
                      : "border-slate-300 bg-white text-transparent group-hover:border-slate-400"
                  }`}
                >
                  <Check className="h-3 w-3" strokeWidth={3} />
                </span>
              </span>
            </button>
          );
        })}
      </div>

      <FieldError id={errorId} message={error} />
    </div>
  );
}
