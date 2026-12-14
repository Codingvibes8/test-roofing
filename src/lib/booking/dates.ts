/**
 * Timezone-safe date helpers for the booking calendar.
 *
 * Dates are handled as local ISO date strings (`YYYY-MM-DD`) throughout the
 * funnel. That avoids the classic UTC off-by-one bug where a user in the UK
 * picks "today" at 00:30 and the server thinks it is yesterday.
 */

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const MS_PER_DAY = 86_400_000;

export const BOOKING_HORIZON_DAYS = 60;

function pad(value: number): string {
  return value.toString().padStart(2, "0");
}

/** Format a Date as a local `YYYY-MM-DD` string (never UTC-shifted). */
export function toIsoDate(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Parse a local `YYYY-MM-DD` string into a Date at local midnight. */
export function parseIsoDate(iso: string): Date {
  const [year, month, day] = iso.split("-").map(Number);
  return new Date(year, month - 1, day);
}

export function isValidIsoDate(iso: string): boolean {
  if (!ISO_DATE_PATTERN.test(iso)) return false;
  const date = parseIsoDate(iso);
  return toIsoDate(date) === iso;
}

/** Today at local midnight. */
export function getToday(): Date {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

export function getTodayIso(): string {
  return toIsoDate(getToday());
}

export function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

export function addDaysIso(iso: string, days: number): string {
  return toIsoDate(addDays(parseIsoDate(iso), days));
}

/** Local day index: 0 = Sunday. */
export function getDayOfWeek(iso: string): number {
  return parseIsoDate(iso).getDay();
}

export function isSunday(iso: string): boolean {
  return getDayOfWeek(iso) === 0;
}

export function isPastDate(iso: string): boolean {
  return iso < getTodayIso();
}

export function isWithinHorizon(iso: string, horizonDays = BOOKING_HORIZON_DAYS): boolean {
  return iso >= getTodayIso() && iso <= addDaysIso(getTodayIso(), horizonDays);
}

export function isSameDay(isoA: string, isoB: string): boolean {
  return isoA === isoB;
}

export function formatLongDate(iso: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(parseIsoDate(iso));
}

export function formatMediumDate(iso: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(parseIsoDate(iso));
}

export function formatShortDate(iso: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(parseIsoDate(iso));
}

export function formatMonthYear(year: number, monthIndex: number): string {
  return new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric" }).format(
    new Date(year, monthIndex, 1)
  );
}

/** Human-readable relative label for the calendar: Today / Tomorrow / weekday. */
export function getRelativeDayLabel(iso: string): string {
  const today = getTodayIso();
  if (iso === today) return "Today";
  if (iso === addDaysIso(today, 1)) return "Tomorrow";
  return new Intl.DateTimeFormat("en-GB", { weekday: "long" }).format(parseIsoDate(iso));
}

/** Number of days between two ISO dates (b - a). */
export function differenceInDays(a: string, b: string): number {
  const start = Date.UTC(parseIsoDate(a).getFullYear(), parseIsoDate(a).getMonth(), parseIsoDate(a).getDate());
  const end = Date.UTC(parseIsoDate(b).getFullYear(), parseIsoDate(b).getMonth(), parseIsoDate(b).getDate());
  return Math.round((end - start) / MS_PER_DAY);
}

export interface CalendarDay {
  readonly iso: string;
  readonly dayOfMonth: number;
  readonly inCurrentMonth: boolean;
  readonly isSunday: boolean;
  readonly isToday: boolean;
  readonly isPast: boolean;
}

export interface CalendarWeek {
  readonly days: readonly CalendarDay[];
}

/**
 * Build a 6×7 calendar grid for a month, starting on Monday (UK convention).
 * Adjacent-month days are included so the grid never jumps height.
 */
export function buildCalendarMonth(year: number, monthIndex: number): readonly CalendarWeek[] {
  const firstOfMonth = new Date(year, monthIndex, 1);
  const firstWeekday = (firstOfMonth.getDay() + 6) % 7; // Monday = 0
  const gridStart = addDays(firstOfMonth, -firstWeekday);
  const today = getTodayIso();

  const weeks: CalendarWeek[] = [];
  for (let week = 0; week < 6; week += 1) {
    const days: CalendarDay[] = [];
    for (let day = 0; day < 7; day += 1) {
      const date = addDays(gridStart, week * 7 + day);
      const iso = toIsoDate(date);
      days.push({
        iso,
        dayOfMonth: date.getDate(),
        inCurrentMonth: date.getMonth() === monthIndex,
        isSunday: date.getDay() === 0,
        isToday: iso === today,
        isPast: iso < today,
      });
    }
    weeks.push({ days });
  }
  return weeks;
}

/** Earliest selectable month (used to disable "previous month" navigation). */
export function getMonthStart(iso: string): Date {
  const date = parseIsoDate(iso);
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

export function getMaxBookingDateIso(): string {
  return addDaysIso(getTodayIso(), BOOKING_HORIZON_DAYS);
}

export function isSameMonth(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth();
}

/** Format a raw phone input into a readable UK number as the user types. */
export function formatUkPhoneInput(raw: string): string {
  const hasPlus = raw.trim().startsWith("+");
  let digits = raw.replace(/[^\d]/g, "");

  if (hasPlus && digits.startsWith("44")) {
    digits = `0${digits.slice(2)}`;
  } else if (!hasPlus && digits.startsWith("44") && digits.length > 10) {
    digits = `0${digits.slice(2)}`;
  }

  digits = digits.slice(0, 11);

  if (digits.length <= 4) return digits;
  if (digits.startsWith("07") || digits.startsWith("02") || digits.startsWith("03")) {
    if (digits.length <= 5) return `${digits.slice(0, 4)} ${digits.slice(4)}`;
    if (digits.startsWith("02") && digits.length > 9) {
      return `${digits.slice(0, 3)} ${digits.slice(3, 7)} ${digits.slice(7)}`.trim();
    }
    return `${digits.slice(0, 5)} ${digits.slice(5)}`.trim();
  }
  if (digits.startsWith("08")) {
    return `${digits.slice(0, 4)} ${digits.slice(4, 7)} ${digits.slice(7)}`.trim();
  }
  return `${digits.slice(0, 5)} ${digits.slice(5)}`.trim();
}

/** Normalise a UK phone number to `0XXXXXXXXXX` for validation/storage. */
export function normalizeUkPhone(raw: string): string {
  let digits = raw.replace(/[^\d+]/g, "");
  if (digits.startsWith("+44")) digits = `0${digits.slice(3)}`;
  else if (digits.startsWith("44") && digits.length > 10) digits = `0${digits.slice(2)}`;
  return digits.replace(/[^\d]/g, "");
}
