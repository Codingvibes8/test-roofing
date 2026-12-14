"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";

import {
  addDaysIso,
  buildCalendarMonth,
  formatMonthYear,
  getDayOfWeek,
  getMonthStart,
  isSameMonth,
  isSunday,
  parseIsoDate,
  type CalendarDay,
} from "@/lib/booking/dates";

interface DatePickerProps {
  value: string | undefined;
  onChange: (iso: string) => void;
  allowSundays: boolean;
  minDate: string;
  maxDate: string;
  invalid?: boolean;
  describedBy?: string;
}

const WEEKDAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;

const DAY_LABEL_FORMATTER = new Intl.DateTimeFormat("en-GB", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});

function monthStartFromIso(iso: string): Date {
  const parsed = parseIsoDate(iso);
  return new Date(parsed.getFullYear(), parsed.getMonth(), 1);
}

export function DatePicker({
  value,
  onChange,
  allowSundays,
  minDate,
  maxDate,
  invalid = false,
  describedBy,
}: DatePickerProps) {
  const [viewMonth, setViewMonth] = useState<Date>(() =>
    value ? monthStartFromIso(value) : monthStartFromIso(minDate)
  );
  const gridRef = useRef<HTMLDivElement>(null);
  const focusIsoRef = useRef<string | null>(null);

  /* After keyboard navigation or month changes, move DOM focus to the target day. */
  useEffect(() => {
    const targetIso = focusIsoRef.current;
    if (!targetIso) return;

    const node = gridRef.current?.querySelector<HTMLButtonElement>(
      `[data-date="${targetIso}"]`
    );

    if (node && !node.disabled) {
      node.focus();
      focusIsoRef.current = null;
    }
  }, [viewMonth, value]);

  const year = viewMonth.getFullYear();
  const monthIndex = viewMonth.getMonth();

  const weeks = useMemo(() => buildCalendarMonth(year, monthIndex), [year, monthIndex]);
  const allDays = useMemo(() => weeks.flatMap((week) => week.days), [weeks]);

  const isDayDisabled = (day: CalendarDay, inView: boolean): boolean => {
    if (!inView) return true;
    if (day.isPast) return true;
    if (day.iso < minDate || day.iso > maxDate) return true;
    if (!allowSundays && day.isSunday) return true;
    return false;
  };

  const inViewDays = allDays.filter((day) => day.inCurrentMonth);
  const selectedInView =
    value !== undefined && inViewDays.some((day) => day.iso === value && !isDayDisabled(day, true));
  const tabbableIso = selectedInView
    ? value
    : inViewDays.find((day) => !isDayDisabled(day, true))?.iso;

  const minMonth = getMonthStart(minDate);
  const maxMonth = getMonthStart(maxDate);
  const canGoPrevious = viewMonth.getTime() > minMonth.getTime();
  const canGoNext = viewMonth.getTime() < maxMonth.getTime();

  function goToMonth(target: Date) {
    setViewMonth(new Date(target.getFullYear(), target.getMonth(), 1));
  }

  function handleDayKeyDown(event: ReactKeyboardEvent<HTMLButtonElement>, day: CalendarDay) {
    const mondayBasedIndex = (getDayOfWeek(day.iso) + 6) % 7;
    let deltaDays: number;

    switch (event.key) {
      case "ArrowLeft":
        deltaDays = -1;
        break;
      case "ArrowRight":
        deltaDays = 1;
        break;
      case "ArrowUp":
        deltaDays = -7;
        break;
      case "ArrowDown":
        deltaDays = 7;
        break;
      case "Home":
        deltaDays = -mondayBasedIndex;
        break;
      case "End":
        deltaDays = 6 - mondayBasedIndex;
        break;
      default:
        return;
    }

    event.preventDefault();

    const targetIso = addDaysIso(day.iso, deltaDays);
    if (targetIso < minDate || targetIso > maxDate) return;
    if (!allowSundays && isSunday(targetIso)) return;

    const targetDate = parseIsoDate(targetIso);
    focusIsoRef.current = targetIso;

    if (!isSameMonth(targetDate, viewMonth)) {
      goToMonth(targetDate);
    }

    onChange(targetIso);
  }

  return (
    <div
      className={`rounded-2xl border bg-white p-3 shadow-sm sm:p-4 ${
        invalid ? "border-red-500 ring-2 ring-red-500/10" : "border-slate-200"
      }`}
      role="group"
      aria-label="Choose an appointment date"
      aria-describedby={describedBy}
    >
      {/* Month navigation */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() =>
            goToMonth(new Date(viewMonth.getFullYear(), viewMonth.getMonth() - 1, 1))
          }
          disabled={!canGoPrevious}
          aria-label="Previous month"
          className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-ink-900 transition-colors hover:border-slate-300 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 disabled:cursor-not-allowed disabled:opacity-35"
        >
          <ChevronLeft className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
        </button>

        <p
          aria-live="polite"
          className="text-sm font-semibold tracking-tight text-ink-950 sm:text-base"
        >
          {formatMonthYear(year, monthIndex)}
        </p>

        <button
          type="button"
          onClick={() =>
            goToMonth(new Date(viewMonth.getFullYear(), viewMonth.getMonth() + 1, 1))
          }
          disabled={!canGoNext}
          aria-label="Next month"
          className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-ink-900 transition-colors hover:border-slate-300 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 disabled:cursor-not-allowed disabled:opacity-35"
        >
          <ChevronRight className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
        </button>
      </div>

      {/* Weekday headings */}
      <div className="mt-3 grid grid-cols-7 gap-1" aria-hidden="true">
        {WEEKDAY_LABELS.map((label, index) => (
          <div
            key={label}
            className={`py-1.5 text-center font-mono text-[10px] font-semibold uppercase tracking-[0.1em] ${
              index === 6 && !allowSundays ? "text-slate-400 line-through" : "text-slate-500"
            }`}
          >
            {label}
          </div>
        ))}
      </div>

      {/* Day grid */}
      <div ref={gridRef} className="mt-1 grid grid-cols-7 gap-1">
        {allDays.map((day) => {
          const disabled = isDayDisabled(day, day.inCurrentMonth);
          const selected = day.iso === value;
          const tabbable = day.iso === tabbableIso;

          const disabledReason = !day.inCurrentMonth
            ? "adjacent month"
            : day.isPast || day.iso < minDate
              ? "past date"
              : day.iso > maxDate
                ? "outside booking window"
                : !allowSundays && day.isSunday
                  ? "Sundays reserved for emergencies"
                  : null;

          const ariaLabel = `${DAY_LABEL_FORMATTER.format(parseIsoDate(day.iso))}${
            disabledReason ? ` — unavailable: ${disabledReason}` : ""
          }`;

          return (
            <button
              key={day.iso}
              type="button"
              data-date={day.iso}
              aria-label={ariaLabel}
              aria-pressed={selected}
              aria-invalid={invalid && !disabled ? true : undefined}
              disabled={disabled}
              tabIndex={tabbable ? 0 : -1}
              onClick={() => onChange(day.iso)}
              onKeyDown={(event) => handleDayKeyDown(event, day)}
              className={`relative flex aspect-square min-h-10 items-center justify-center rounded-xl text-sm font-semibold transition-all duration-150 focus-visible:z-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-1 ${
                selected
                  ? "bg-brand-600 text-white shadow-md shadow-brand-900/20"
                  : disabled
                    ? "cursor-not-allowed text-slate-300"
                    : "text-ink-950 hover:bg-brand-50 hover:text-brand-800"
              } ${
                !selected && !disabled && day.isToday
                  ? "ring-1 ring-inset ring-brand-400"
                  : ""
              } ${!day.inCurrentMonth ? "opacity-40" : ""}`}
            >
              {day.dayOfMonth}
              {day.isToday && !selected ? (
                <span
                  aria-hidden="true"
                  className="absolute bottom-1 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-brand-600"
                />
              ) : null}
            </button>
          );
        })}
      </div>

      {/* Calendar legend */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-slate-100 pt-3 text-[11px] leading-relaxed">
        <span className="flex items-center gap-1.5 text-slate-500">
          <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-brand-600" />
          Today is outlined
        </span>
        {allowSundays ? (
          <span className="font-medium text-red-700">
            Emergency scheduling: Sundays unlocked
          </span>
        ) : (
          <span className="text-slate-500">Sundays reserved for emergencies</span>
        )}
      </div>
    </div>
  );
}
