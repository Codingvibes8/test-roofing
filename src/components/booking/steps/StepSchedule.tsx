"use client";

import { CalendarDays, Loader2, RefreshCw, Siren } from "lucide-react";
import { useEffect } from "react";

import { DatePicker } from "@/components/booking/DatePicker";
import { StepHeader } from "@/components/booking/steps/StepHeader";
import type { StepScheduleProps } from "@/components/booking/steps/types";
import { FieldError } from "@/components/booking/ui/Field";
import { RadioCardGroup, type RadioCardOption } from "@/components/booking/ui/RadioCardGroup";
import {
  TIME_WINDOW_OPTIONS,
  type TimeWindow,
} from "@/lib/constants/booking-options";
import {
  differenceInDays,
  formatLongDate,
  formatMediumDate,
  getMaxBookingDateIso,
  getTodayIso,
} from "@/lib/booking/dates";

export function StepSchedule({
  draft,
  errors,
  update,
  headingRef,
  availability,
  onRetryAvailability,
}: StepScheduleProps) {
  const isEmergency = draft.serviceType === "emergency_leak";
  const minDate = getTodayIso();
  const maxDate = getMaxBookingDateIso();

  const scheduledDateError = errors.scheduledDate?.[0];
  const timeWindowError = errors.timeWindow?.[0];

  const priorityEligible =
    draft.scheduledDate !== undefined &&
    differenceInDays(minDate, draft.scheduledDate) <= 1 &&
    draft.scheduledDate >= minDate;

  /* A priority dispatch window can only be used today/tomorrow and only for emergencies. */
  useEffect(() => {
    if (
      draft.timeWindow === "priority_dispatch" &&
      (!isEmergency || !priorityEligible)
    ) {
      update({ timeWindow: undefined });
    }
  }, [draft.timeWindow, isEmergency, priorityEligible, update]);

  const applicableWindows = TIME_WINDOW_OPTIONS.filter(
    (option) => isEmergency || !option.emergencyOnly
  );

  const readySlots = availability.status === "ready" ? availability.slots : null;
  const totalRemaining = readySlots
    ? applicableWindows.reduce((total, option) => total + (readySlots[option.value]?.remaining ?? 0), 0)
    : null;

  const timeWindowOptions: readonly RadioCardOption<TimeWindow>[] = applicableWindows.map(
    (option) => {
      const slot = readySlots?.[option.value];
      const full = slot ? !slot.available : false;
      const noDate = !draft.scheduledDate;
      const notEligible = option.value === "priority_dispatch" && !priorityEligible;

      const disabled = noDate || full || notEligible;

      let badge: string | undefined;
      let badgeTone: RadioCardOption<TimeWindow>["badgeTone"] = "default";

      if (notEligible) {
        badge = "Today / tomorrow only";
        badgeTone = "warning";
      } else if (full) {
        badge = "Full";
        badgeTone = "danger";
      } else if (slot) {
        badge = slot.remaining === 1 ? "1 place left" : `${slot.remaining} places left`;
        badgeTone = slot.remaining <= 1 ? "warning" : "success";
      } else if (availability.status === "loading") {
        badge = "Checking…";
      } else if (option.value === "priority_dispatch") {
        badge = "Within 24h";
        badgeTone = "danger";
      }

      const disabledReason = noDate
        ? "Choose a date first"
        : notEligible
          ? "Only available for today or tomorrow"
          : full
            ? "Fully booked — choose another window"
            : undefined;

      const description =
        option.value === "priority_dispatch"
          ? "Emergency crew dispatched today or first thing tomorrow."
          : `${option.start}–${option.end} · ${option.description}`;

      return {
        value: option.value,
        title: option.label,
        description,
        badge,
        badgeTone,
        disabled,
        disabledReason,
      };
    }
  );

  return (
    <div>
      <StepHeader
        step={4}
        title="Pick a date and arrival window"
        description="Live availability is checked against our dispatch diary. We will confirm the exact arrival time before the visit."
        headingRef={headingRef}
      />

      <div className="mt-7 space-y-8">
        {isEmergency ? (
          <div className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4">
            <span
              aria-hidden="true"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-red-600 text-white shadow-sm shadow-red-900/20"
            >
              <Siren className="h-5 w-5" strokeWidth={1.75} />
            </span>
            <div>
              <p className="text-sm font-bold text-red-900">Emergency scheduling unlocked</p>
              <p className="mt-1 text-xs leading-relaxed text-red-800">
                Same-day and Sunday slots are available. Choose <strong>Urgent Priority Dispatch</strong>{" "}
                for today or tomorrow, or a standard window if you can wait.
              </p>
            </div>
          </div>
        ) : null}

        {/* Date */}
        <section aria-labelledby="date-heading">
          <div className="mb-3">
            <h3 id="date-heading" className="text-base font-bold tracking-tight text-ink-950">
              Choose a date
            </h3>
            <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
              {isEmergency
                ? "Sundays are available for emergency call-outs."
                : "Surveys run Monday to Saturday. Sundays are reserved for emergencies."}
            </p>
          </div>

          <DatePicker
            value={draft.scheduledDate}
            onChange={(iso) => update({ scheduledDate: iso, timeWindow: undefined })}
            allowSundays={isEmergency}
            minDate={minDate}
            maxDate={maxDate}
            invalid={Boolean(scheduledDateError)}
            describedBy={scheduledDateError ? "scheduledDate-error" : undefined}
          />
          <FieldError id="scheduledDate-error" message={scheduledDateError} />

          {draft.scheduledDate ? (
            <p className="mt-2.5 flex items-center gap-2 text-xs font-medium text-slate-600">
              <CalendarDays className="h-3.5 w-3.5 text-brand-600" strokeWidth={1.75} aria-hidden="true" />
              Selected: {formatLongDate(draft.scheduledDate)}
            </p>
          ) : null}
        </section>

        {/* Arrival windows */}
        <section aria-labelledby="window-heading">
          <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
            <div>
              <h3 id="window-heading" className="text-base font-bold tracking-tight text-ink-950">
                Arrival window
              </h3>
              <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
                {draft.scheduledDate
                  ? `Live capacity for ${formatMediumDate(draft.scheduledDate)}.`
                  : "Choose a date above to see live capacity."}
              </p>
            </div>

            {availability.status === "loading" ? (
              <span
                role="status"
                className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600"
              >
                <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                Checking availability…
              </span>
            ) : null}
          </div>

          <RadioCardGroup
            name="timeWindow"
            label="Arrival window"
            value={draft.timeWindow}
            onChange={(value) => update({ timeWindow: value })}
            options={timeWindowOptions}
            columns={2}
            density="compact"
            error={timeWindowError}
          />

          <div aria-live="polite" className="mt-3">
            {availability.status === "ready" && totalRemaining !== null ? (
              <p
                className={`rounded-xl px-3.5 py-2.5 text-xs leading-relaxed ring-1 ring-inset ${
                  totalRemaining === 0
                    ? "bg-red-50 text-red-800 ring-red-200"
                    : "bg-emerald-50 text-emerald-800 ring-emerald-200"
                }`}
              >
                {totalRemaining === 0
                  ? "Every window is currently full for this date. Choose another date or call us — cancellations come up daily."
                  : `${totalRemaining} survey ${
                      totalRemaining === 1 ? "place remains" : "places remain"
                    } across this date. Capacity is capped at 3 surveys per window (2 for priority dispatch).`}
              </p>
            ) : availability.status === "error" ? (
              <div className="flex flex-wrap items-start justify-between gap-3 rounded-xl bg-amber-50 px-3.5 py-2.5 text-xs leading-relaxed text-amber-900 ring-1 ring-inset ring-amber-200">
                <span>{availability.message ?? "Live availability is temporarily unavailable."}</span>
                <button
                  type="button"
                  onClick={onRetryAvailability}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-amber-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-amber-900 transition-colors hover:bg-amber-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-600 focus-visible:ring-offset-2"
                >
                  <RefreshCw className="h-3 w-3" strokeWidth={2} aria-hidden="true" />
                  Retry
                </button>
              </div>
            ) : availability.status === "idle" ? (
              <p className="text-[11px] leading-relaxed text-slate-500">
                Choose a date to load live slot availability.
              </p>
            ) : null}
          </div>
        </section>
      </div>
    </div>
  );
}
