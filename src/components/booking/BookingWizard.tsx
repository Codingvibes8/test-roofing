"use client";

import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Loader2,
  Lock,
  Phone,
} from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react";

import { BookingConfirmation } from "@/components/booking/BookingConfirmation";
import { BookingProgress } from "@/components/booking/BookingProgress";
import { BookingSummarySidebar } from "@/components/booking/BookingSummarySidebar";
import { StepContact } from "@/components/booking/steps/StepContact";
import { StepLocation } from "@/components/booking/steps/StepLocation";
import { StepPropertyProfile } from "@/components/booking/steps/StepPropertyProfile";
import { StepSchedule } from "@/components/booking/steps/StepSchedule";
import { StepServiceTriage } from "@/components/booking/steps/StepServiceTriage";
import type { AvailabilityState } from "@/components/booking/steps/types";
import { createBooking } from "@/app/actions/create-booking";
import { getSlotAvailability } from "@/app/actions/get-slot-availability";
import { siteConfig } from "@/data/siteData";
import type { BookingRecord } from "@/db/schema";
import {
  getIssueFlagsForService,
  getUrgencyForService,
  isBookingStep,
  type ServiceType,
} from "@/lib/constants/booking-options";
import { isSunday } from "@/lib/booking/dates";
import {
  EMPTY_BOOKING_DRAFT,
  getFirstIncompleteStep,
  getStepForField,
  hydrateBookingDraft,
  validateBookingStep,
  type BookingDraft,
  type BookingStep,
  type FieldErrors,
} from "@/lib/validations/booking";

const STORAGE_KEY = "apex-roofing:booking-draft:v1";

const IDLE_AVAILABILITY: AvailabilityState = {
  status: "idle",
  date: null,
  slots: null,
  message: null,
};

function parseStepParam(value: string | null): BookingStep | null {
  if (!value) return null;
  const parsed = Number(value);
  return isBookingStep(parsed) ? parsed : null;
}

function createEmptyDraft(): BookingDraft {
  return { ...EMPTY_BOOKING_DRAFT, issueFlags: [] };
}

function buildSubmissionPayload(draft: BookingDraft): Record<string, unknown> {
  return {
    serviceType: draft.serviceType,
    urgencyTier: draft.serviceType
      ? getUrgencyForService(draft.serviceType)
      : draft.urgencyTier,
    propertyType: draft.propertyType,
    roofMaterial: draft.roofMaterial,
    buildingHeight: draft.buildingHeight,
    issueFlags: draft.issueFlags,
    notes: draft.notes,
    postcode: draft.postcode,
    addressLine1: draft.addressLine1,
    addressLine2: draft.addressLine2,
    city: draft.city,
    serviceZone: draft.serviceZone,
    scheduledDate: draft.scheduledDate,
    timeWindow: draft.timeWindow,
    customerName: draft.customerName,
    customerEmail: draft.customerEmail,
    customerPhone: draft.customerPhone,
    preferredContact: draft.preferredContact,
    consent: draft.consent,
  };
}

function stepsWithErrors(fieldErrors: FieldErrors): BookingStep[] {
  const found = new Set<BookingStep>();
  for (const field of Object.keys(fieldErrors)) {
    const step = getStepForField(field);
    if (step !== null) found.add(step);
  }
  return [...found].sort((a, b) => a - b);
}

export function BookingWizard() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [hydrated, setHydrated] = useState(false);
  const [draft, setDraft] = useState<BookingDraft>(createEmptyDraft);
  const [step, setStep] = useState<BookingStep>(1);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmation, setConfirmation] = useState<BookingRecord | null>(null);

  const [availability, setAvailability] = useState<AvailabilityState>(IDLE_AVAILABILITY);
  const [availabilityNonce, setAvailabilityNonce] = useState(0);

  const containerRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const previousStepRef = useRef<BookingStep | null>(null);
  const skipStepFocusRef = useRef(false);

  /* ---------------------------------------------------------------------- */
  /*  Hydrate from sessionStorage + URL step on mount                        */
  /* ---------------------------------------------------------------------- */

  useEffect(() => {
    let restored = createEmptyDraft();

    try {
      const stored = window.sessionStorage.getItem(STORAGE_KEY);
      if (stored) {
        restored = hydrateBookingDraft(JSON.parse(stored) as unknown);
      }
    } catch {
      restored = createEmptyDraft();
    }

    /* Hydrating the form from sessionStorage is a one-time sync with an
       external store, so the usual "no setState in effects" guidance does not
       apply here — there is no render-time source for these values. */
    /* eslint-disable react-hooks/set-state-in-effect */
    setDraft(restored);

    const firstIncomplete = getFirstIncompleteStep(restored);
    const urlStep = parseStepParam(searchParams.get("step"));
    const targetStep: BookingStep =
      urlStep !== null && urlStep < firstIncomplete ? urlStep : firstIncomplete;

    setStep(targetStep);
    setHydrated(true);
    /* eslint-enable react-hooks/set-state-in-effect */
    /* Read once on mount — subsequent URL changes are written by this component. */
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ---------------------------------------------------------------------- */
  /*  Persist draft to sessionStorage                                        */
  /* ---------------------------------------------------------------------- */

  useEffect(() => {
    if (!hydrated || confirmation) return;

    try {
      window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(draft));
    } catch {
      /* Storage can be unavailable (private mode / quota); the wizard still works. */
    }
  }, [draft, hydrated, confirmation]);

  /* ---------------------------------------------------------------------- */
  /*  Sync the current step into the URL                                     */
  /* ---------------------------------------------------------------------- */

  useEffect(() => {
    if (!hydrated || confirmation) return;
    router.replace(`${pathname}?step=${step}`, { scroll: false });
  }, [step, hydrated, confirmation, pathname, router]);

  /* ---------------------------------------------------------------------- */
  /*  Live slot availability                                                 */
  /* ---------------------------------------------------------------------- */

  useEffect(() => {
    if (!hydrated || confirmation || step !== 4) return;

    const date = draft.scheduledDate;
    if (!date) return;

    let cancelled = false;

    /* Reflect the newly selected date immediately, before the request settles. */
    /* eslint-disable-next-line react-hooks/set-state-in-effect */
    setAvailability((previous) => ({
      status: "loading",
      date,
      slots: previous.date === date ? previous.slots : null,
      message: null,
    }));

    getSlotAvailability(date)
      .then((result) => {
        if (cancelled) return;
        if (result.success) {
          setAvailability({
            status: "ready",
            date: result.date,
            slots: result.slots,
            message: null,
          });

          /* If live data shows the chosen window has just filled, deselect it. */
          setDraft((previous) => {
            if (!previous.timeWindow) return previous;
            const slot = result.slots[previous.timeWindow];
            if (!slot || slot.available) return previous;
            return { ...previous, timeWindow: undefined };
          });
        } else {
          setAvailability({
            status: "error",
            date,
            slots: null,
            message: result.message,
          });
        }
      })
      .catch(() => {
        if (cancelled) return;
        setAvailability({
          status: "error",
          date,
          slots: null,
          message:
            "Live availability is temporarily unavailable. You can still request this slot and we will confirm it.",
        });
      });

    return () => {
      cancelled = true;
    };
  }, [hydrated, confirmation, step, draft.scheduledDate, availabilityNonce]);

  /* ---------------------------------------------------------------------- */
  /*  Focus management on step changes                                       */
  /* ---------------------------------------------------------------------- */

  useEffect(() => {
    if (!hydrated || confirmation) return;

    if (
      previousStepRef.current !== null &&
      previousStepRef.current !== step
    ) {
      if (skipStepFocusRef.current) {
        skipStepFocusRef.current = false;
      } else {
        headingRef.current?.focus({ preventScroll: true });
        containerRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }

    previousStepRef.current = step;
  }, [step, hydrated, confirmation]);

  /* ---------------------------------------------------------------------- */
  /*  Draft helpers                                                          */
  /* ---------------------------------------------------------------------- */

  const clearErrorKeys = useCallback((keys: string[]) => {
    if (keys.length === 0) return;

    setErrors((previous) => {
      let changed = false;
      const next: FieldErrors = { ...previous };

      for (const key of keys) {
        if (key in next) {
          delete next[key];
          changed = true;
        }
      }

      return changed ? next : previous;
    });
  }, []);

  const update = useCallback(
    (patch: Partial<BookingDraft>) => {
      setDraft((previous) => ({ ...previous, ...patch }));
      clearErrorKeys(Object.keys(patch));
      setSubmitError(null);
    },
    [clearErrorKeys]
  );

  const handleServiceChange = useCallback(
    (serviceType: ServiceType) => {
      const urgencyTier = getUrgencyForService(serviceType);
      const isEmergency = serviceType === "emergency_leak";

      setDraft((previous) => {
        const allowedFlags = new Set<string>(
          getIssueFlagsForService(serviceType).map((option) => option.value)
        );
        const issueFlags = previous.issueFlags.filter((flag) => allowedFlags.has(flag));

        const keepWindow =
          previous.timeWindow !== undefined &&
          (isEmergency || previous.timeWindow !== "priority_dispatch");

        const keepDate =
          previous.scheduledDate !== undefined &&
          (isEmergency || !isSunday(previous.scheduledDate));

        return {
          ...previous,
          serviceType,
          urgencyTier,
          issueFlags,
          timeWindow: keepWindow ? previous.timeWindow : undefined,
          scheduledDate: keepDate ? previous.scheduledDate : undefined,
        };
      });

      clearErrorKeys(["serviceType", "issueFlags", "timeWindow", "scheduledDate"]);
      setSubmitError(null);

      if (!isEmergency && draft.scheduledDate && isSunday(draft.scheduledDate)) {
        setAvailability(IDLE_AVAILABILITY);
      }
    },
    [clearErrorKeys, draft.scheduledDate]
  );

  const focusFirstError = useCallback((fieldErrors: FieldErrors) => {
    const fields = Object.keys(fieldErrors);

    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        /* Focus the error that appears highest on the page, not merely the
           first key emitted by Zod (superRefine issues can come last). */
        const errorElements = fields
          .map((field) => document.getElementById(`${field}-error`))
          .filter((element): element is HTMLElement => element !== null)
          .sort((a, b) =>
            a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1
          );

        const errorElement = errorElements[0];

        if (errorElement) {
          errorElement.setAttribute("tabindex", "-1");
          errorElement.scrollIntoView({ behavior: "smooth", block: "center" });
          errorElement.focus({ preventScroll: true });
          return;
        }

        headingRef.current?.focus({ preventScroll: true });
      });
    });
  }, []);

  /* ---------------------------------------------------------------------- */
  /*  Navigation                                                             */
  /* ---------------------------------------------------------------------- */

  const maxReachableStep = useMemo<BookingStep>(
    () => getFirstIncompleteStep(draft),
    [draft]
  );

  const handleNavigate = useCallback(
    (target: BookingStep) => {
      if (target === step || target > maxReachableStep || isSubmitting) return;
      setErrors({});
      setSubmitError(null);
      setStep(target);
    },
    [step, maxReachableStep, isSubmitting]
  );

  const handleBack = useCallback(() => {
    if (step <= 1 || isSubmitting) return;
    setErrors({});
    setSubmitError(null);
    setStep((step - 1) as BookingStep);
  }, [step, isSubmitting]);

  /* ---------------------------------------------------------------------- */
  /*  Submission                                                             */
  /* ---------------------------------------------------------------------- */

  const submitBooking = useCallback(async () => {
    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const result = await createBooking(buildSubmissionPayload(draft));

      if (result.success) {
        setConfirmation(result.data);
        setErrors({});
        setSubmitError(null);

        try {
          window.sessionStorage.removeItem(STORAGE_KEY);
        } catch {
          /* Storage unavailable — confirmation still works. */
        }

        router.replace(pathname, { scroll: false });
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }

      const fieldErrors = result.fieldErrors ?? {};

      if (Object.keys(fieldErrors).length > 0) {
        const affectedSteps = stepsWithErrors(fieldErrors);
        const targetStep: BookingStep =
          affectedSteps.length > 0 ? affectedSteps[0] : 5;

        setErrors(fieldErrors);

        if (fieldErrors.timeWindow) {
          setAvailabilityNonce((value) => value + 1);
        }

        if (targetStep !== step) {
          skipStepFocusRef.current = true;
          setStep(targetStep);
        }

        focusFirstError(fieldErrors);
      }

      setSubmitError(
        result.message ??
          `We could not save your booking just now. Please try again, or call ${siteConfig.phoneDisplay}.`
      );
    } catch {
      setSubmitError(
        `We could not save your booking just now. Please try again, or call ${siteConfig.phoneDisplay}.`
      );
    } finally {
      setIsSubmitting(false);
    }
  }, [draft, step, focusFirstError, pathname, router]);

  const handlePrimary = useCallback(
    (event?: FormEvent<HTMLFormElement>) => {
      event?.preventDefault();
      if (isSubmitting) return;

      setSubmitError(null);

      const currentResult = validateBookingStep(step, draft);
      if (!currentResult.success) {
        setErrors(currentResult.fieldErrors);
        focusFirstError(currentResult.fieldErrors);
        return;
      }

      if (step < 5) {
        setErrors({});
        setStep((step + 1) as BookingStep);
        return;
      }

      /* Final safety net: re-validate every earlier step before submitting. */
      for (let candidate = 1; candidate < 5; candidate += 1) {
        const candidateStep = candidate as BookingStep;
        const result = validateBookingStep(candidateStep, draft);
        if (!result.success) {
          setErrors(result.fieldErrors);
          skipStepFocusRef.current = true;
          setStep(candidateStep);
          focusFirstError(result.fieldErrors);
          return;
        }
      }

      setErrors({});
      void submitBooking();
    },
    [draft, step, isSubmitting, focusFirstError, submitBooking]
  );

  const handleStartNew = useCallback(() => {
    try {
      window.sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      /* ignore */
    }

    setConfirmation(null);
    setDraft(createEmptyDraft());
    setErrors({});
    setSubmitError(null);
    setAvailability(IDLE_AVAILABILITY);
    setStep(1);
    router.replace(`${pathname}?step=1`, { scroll: false });
  }, [pathname, router]);

  const handleRetryAvailability = useCallback(() => {
    setAvailabilityNonce((value) => value + 1);
  }, []);

  /* ---------------------------------------------------------------------- */
  /*  Render                                                                 */
  /* ---------------------------------------------------------------------- */

  if (!hydrated) {
    return (
      <div
        className="mx-auto max-w-6xl"
        aria-busy="true"
        aria-label="Loading booking form"
      >
        <div className="h-[68px] animate-pulse rounded-2xl border border-slate-200 bg-white/80" />
        <div className="mt-5 grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
            <div className="h-3 w-24 animate-pulse rounded-full bg-slate-100" />
            <div className="mt-4 h-8 w-2/3 animate-pulse rounded-lg bg-slate-100" />
            <div className="mt-3 h-4 w-full max-w-lg animate-pulse rounded-full bg-slate-100" />
            <div className="mt-8 grid gap-3 sm:grid-cols-2">
              {Array.from({ length: 4 }).map((_, index) => (
                <div
                  key={index}
                  className="h-28 animate-pulse rounded-2xl border border-slate-100 bg-slate-50"
                />
              ))}
            </div>
            <div className="mt-8 flex justify-end">
              <div className="h-11 w-36 animate-pulse rounded-full bg-slate-100" />
            </div>
          </div>
          <div className="hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:block">
            <div className="h-4 w-28 animate-pulse rounded-full bg-slate-100" />
            <div className="mt-4 space-y-4">
              {Array.from({ length: 5 }).map((_, index) => (
                <div key={index} className="h-12 animate-pulse rounded-xl bg-slate-50" />
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (confirmation) {
    return (
      <BookingConfirmation booking={confirmation} onStartNew={handleStartNew} />
    );
  }

  const isEmergencyService = draft.serviceType === "emergency_leak";

  return (
    <div className="mx-auto max-w-6xl">
      <BookingProgress
        currentStep={step}
        maxReachableStep={maxReachableStep}
        onNavigate={handleNavigate}
      />

      <div className="mt-5 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <form
          noValidate
          onSubmit={handlePrimary}
          aria-busy={isSubmitting}
          className="scroll-mt-36"
        >
          <div
            ref={containerRef}
            className="scroll-mt-36 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm shadow-ink-950/5 sm:p-7 lg:p-8"
          >
            <fieldset disabled={isSubmitting} className="min-w-0 border-0 p-0">
              <legend className="sr-only">
                Step {step} of 5 — {step === 1
                  ? "Service and urgency"
                  : step === 2
                    ? "Roof and property"
                    : step === 3
                      ? "Location"
                      : step === 4
                        ? "Schedule"
                        : "Contact and confirm"}
              </legend>

              <div key={step} className="step-enter">
                {step === 1 ? (
                  <StepServiceTriage
                    draft={draft}
                    errors={errors}
                    update={update}
                    onServiceChange={handleServiceChange}
                    headingRef={headingRef}
                  />
                ) : null}

                {step === 2 ? (
                  <StepPropertyProfile
                    draft={draft}
                    errors={errors}
                    update={update}
                    headingRef={headingRef}
                  />
                ) : null}

                {step === 3 ? (
                  <StepLocation
                    draft={draft}
                    errors={errors}
                    update={update}
                    headingRef={headingRef}
                  />
                ) : null}

                {step === 4 ? (
                  <StepSchedule
                    draft={draft}
                    errors={errors}
                    update={update}
                    headingRef={headingRef}
                    availability={availability}
                    onRetryAvailability={handleRetryAvailability}
                  />
                ) : null}

                {step === 5 ? (
                  <StepContact
                    draft={draft}
                    errors={errors}
                    update={update}
                    headingRef={headingRef}
                  />
                ) : null}
              </div>
            </fieldset>

            {submitError ? (
              <div
                role="alert"
                className="mt-6 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium leading-relaxed text-red-800"
              >
                <AlertTriangle
                  className="mt-0.5 h-4 w-4 shrink-0"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <div>
                  <p>{submitError}</p>
                  <a
                    href={`tel:${siteConfig.phone}`}
                    className="mt-1 inline-flex items-center gap-1.5 font-semibold text-red-900 underline decoration-red-300 underline-offset-2 hover:text-red-950"
                  >
                    <Phone className="h-3 w-3" strokeWidth={2} aria-hidden="true" />
                    Call {siteConfig.phoneDisplay}
                  </a>
                </div>
              </div>
            ) : null}

            <div className="mt-8 flex flex-col-reverse gap-3 border-t border-slate-100 pt-6 sm:flex-row sm:items-center sm:justify-between">
              {step > 1 ? (
                <button
                  type="button"
                  onClick={handleBack}
                  disabled={isSubmitting}
                  className="inline-flex items-center justify-center gap-2 rounded-full border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-ink-950 transition-colors duration-200 hover:border-slate-400 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <ArrowLeft className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                  Back
                </button>
              ) : (
                <p className="hidden items-center gap-1.5 text-xs text-slate-500 sm:flex">
                  <Lock className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                  Takes about 90 seconds · No payment today
                </p>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                aria-disabled={isSubmitting}
                className={`inline-flex items-center justify-center gap-2 rounded-full bg-brand-600 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-brand-900/20 transition-all duration-200 hover:bg-brand-700 hover:shadow-brand-900/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-70 sm:min-w-[190px] ${
                  isEmergencyService && step === 5 ? "bg-red-700 hover:bg-red-800" : ""
                }`}
              >
                {isSubmitting ? (
                  <>
                    <Loader2
                      className="h-4 w-4 animate-spin"
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                    Confirming booking…
                  </>
                ) : step < 5 ? (
                  <>
                    Continue
                    <ArrowRight className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                    {isEmergencyService ? "Confirm emergency booking" : "Confirm booking"}
                  </>
                )}
              </button>
            </div>
          </div>
        </form>

        <BookingSummarySidebar
          draft={draft}
          currentStep={step}
          serviceZone={draft.serviceZone}
        />
      </div>

      <p className="mt-6 flex items-center justify-center gap-1.5 text-center text-xs text-slate-500 lg:hidden">
        <Lock className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
        Secured with encryption · No payment today
      </p>
    </div>
  );
}
