"use client";

import { Check, ChevronDown, FileText, Lock, ShieldCheck } from "lucide-react";
import Link from "next/link";

import { BookingReceipt } from "@/components/booking/BookingReceipt";
import { StepHeader } from "@/components/booking/steps/StepHeader";
import type { StepBaseProps } from "@/components/booking/steps/types";
import { FieldError, FieldLabel, inputClass } from "@/components/booking/ui/Field";
import { RadioCardGroup, type RadioCardOption } from "@/components/booking/ui/RadioCardGroup";
import {
  CONTACT_METHOD_OPTIONS,
  WHAT_HAPPENS_NEXT,
  type PreferredContact,
} from "@/lib/constants/booking-options";
import { formatUkPhoneInput, normalizeUkPhone } from "@/lib/booking/dates";

export function StepContact({ draft, errors, update, headingRef }: StepBaseProps) {
  const nameError = errors.customerName?.[0];
  const emailError = errors.customerEmail?.[0];
  const phoneError = errors.customerPhone?.[0];
  const preferredContactError = errors.preferredContact?.[0];
  const consentError = errors.consent?.[0];

  const contactOptions: readonly RadioCardOption<PreferredContact>[] = CONTACT_METHOD_OPTIONS.map(
    (option) => ({
      value: option.value,
      title: option.label,
      description: option.description,
      icon: option.icon,
    })
  );

  function handlePhoneChange(raw: string) {
    if (raw.trim().startsWith("+")) {
      update({ customerPhone: raw.replace(/[^\d+ ]/g, "").slice(0, 16) });
      return;
    }
    update({ customerPhone: formatUkPhoneInput(raw) });
  }

  function handlePhoneBlur() {
    const normalized = normalizeUkPhone(draft.customerPhone);
    if (normalized.length >= 10) {
      update({ customerPhone: formatUkPhoneInput(normalized) });
    }
  }

  return (
    <div>
      <StepHeader
        step={5}
        title="Almost done — where should we send confirmation?"
        description="We only use these details to coordinate your visit and send your written quote. No spam, no obligation, no payment today."
        headingRef={headingRef}
      />

      <div className="mt-7 space-y-6">
        <div>
          <FieldLabel htmlFor="customerName" required>
            Full name
          </FieldLabel>
          <input
            id="customerName"
            name="customerName"
            type="text"
            autoComplete="name"
            placeholder="Alex Morgan"
            value={draft.customerName}
            onChange={(event) => update({ customerName: event.target.value })}
            aria-invalid={nameError ? true : undefined}
            aria-describedby={nameError ? "customerName-error" : undefined}
            className={inputClass(Boolean(nameError))}
          />
          <FieldError id="customerName-error" message={nameError} />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <FieldLabel htmlFor="customerEmail" required>
              Email address
            </FieldLabel>
            <input
              id="customerEmail"
              name="customerEmail"
              type="email"
              inputMode="email"
              autoComplete="email"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="alex@example.com"
              value={draft.customerEmail}
              onChange={(event) => update({ customerEmail: event.target.value })}
              aria-invalid={emailError ? true : undefined}
              aria-describedby={emailError ? "customerEmail-error" : undefined}
              className={inputClass(Boolean(emailError))}
            />
            <FieldError id="customerEmail-error" message={emailError} />
          </div>

          <div>
            <FieldLabel htmlFor="customerPhone" required>
              Phone number
            </FieldLabel>
            <input
              id="customerPhone"
              name="customerPhone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder="07123 456789"
              value={draft.customerPhone}
              onChange={(event) => handlePhoneChange(event.target.value)}
              onBlur={handlePhoneBlur}
              aria-invalid={phoneError ? true : undefined}
              aria-describedby={phoneError ? "customerPhone-error" : "customerPhone-hint"}
              className={`${inputClass(Boolean(phoneError))} font-mono tracking-tight`}
            />
            {!phoneError ? (
              <p id="customerPhone-hint" className="mt-1.5 text-xs leading-relaxed text-slate-500">
                UK mobile or landline. Formatted as you type.
              </p>
            ) : null}
            <FieldError id="customerPhone-error" message={phoneError} />
          </div>
        </div>

        <section aria-labelledby="preferred-contact-heading">
          <div className="mb-3">
            <h3
              id="preferred-contact-heading"
              className="text-base font-bold tracking-tight text-ink-950"
            >
              Preferred contact method
            </h3>
            <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
              How should our coordinator confirm your arrival time?
            </p>
          </div>

          <RadioCardGroup
            name="preferredContact"
            label="Preferred contact method"
            value={draft.preferredContact}
            onChange={(value) => update({ preferredContact: value })}
            options={contactOptions}
            columns={3}
            density="compact"
            error={preferredContactError}
          />
        </section>

        {/* Consent */}
        <div>
          <label
            className={`flex cursor-pointer items-start gap-3 rounded-xl border-2 bg-slate-50 p-3.5 transition-all duration-200 focus-within:ring-2 focus-within:ring-brand-600 focus-within:ring-offset-2 ${
              consentError ? "border-red-400" : "border-slate-200 hover:border-slate-300"
            }`}
          >
            <input
              id="consent"
              name="consent"
              type="checkbox"
              checked={draft.consent}
              onChange={(event) => update({ consent: event.target.checked })}
              aria-invalid={consentError ? true : undefined}
              aria-describedby={consentError ? "consent-error" : undefined}
              className="sr-only"
            />
            <span
              aria-hidden="true"
              className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2 transition-colors duration-150 ${
                draft.consent
                  ? "border-brand-600 bg-brand-600 text-white"
                  : "border-slate-300 bg-white text-transparent"
              }`}
            >
              <Check className="h-3 w-3" strokeWidth={3} />
            </span>
            <span className="text-xs leading-relaxed text-slate-700">
              I agree to be contacted by {""}
              <strong className="font-semibold text-ink-950">Apex Roofing &amp; Property Care</strong>{" "}
              about this booking, and I&apos;ve read the{" "}
              <Link
                href="/privacy"
                className="font-semibold text-brand-700 underline decoration-brand-300 underline-offset-2 hover:text-brand-800"
              >
                privacy policy
              </Link>
              .
            </span>
          </label>
          <FieldError id="consent-error" message={consentError} />
        </div>

        {/* Mobile summary receipt */}
        <details className="group rounded-2xl border border-slate-200 bg-white p-4 lg:hidden">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2 [&::-webkit-details-marker]:hidden">
            <span className="flex items-center gap-2 text-sm font-bold text-ink-950">
              <FileText className="h-4 w-4 text-brand-600" strokeWidth={1.75} aria-hidden="true" />
              Review your booking summary
            </span>
            <ChevronDown
              className="h-4 w-4 shrink-0 text-slate-500 transition-transform duration-200 group-open:rotate-180"
              strokeWidth={2}
              aria-hidden="true"
            />
          </summary>
          <div className="mt-4 border-t border-slate-100 pt-4">
            <BookingReceipt data={draft} />
          </div>
        </details>

        {/* What happens next */}
        <section
          aria-labelledby="next-heading"
          className="rounded-2xl border border-slate-200 bg-slate-50 p-5"
        >
          <div className="flex items-center gap-2.5">
            <span
              aria-hidden="true"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-brand-600 shadow-sm"
            >
              <ShieldCheck className="h-4 w-4" strokeWidth={1.75} />
            </span>
            <div>
              <h3 id="next-heading" className="text-sm font-bold tracking-tight text-ink-950">
                What happens next
              </h3>
              <p className="text-xs text-slate-500">No-obligation written quote. Fully insured &amp; vetted surveyors.</p>
            </div>
          </div>

          <ol className="mt-4 space-y-3">
            {WHAT_HAPPENS_NEXT.map((item, index) => (
              <li key={item.title} className="flex items-start gap-3">
                <span
                  aria-hidden="true"
                  className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-600 font-mono text-[11px] font-bold text-white"
                >
                  {index + 1}
                </span>
                <div>
                  <p className="text-xs font-semibold text-ink-950">{item.title}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-600">{item.description}</p>
                </div>
              </li>
            ))}
          </ol>

          <p className="mt-4 flex items-center gap-1.5 border-t border-slate-200 pt-3 text-[11px] leading-relaxed text-slate-500">
            <Lock className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            Your details are encrypted in transit and never sold. No payment is taken today.
          </p>
        </section>
      </div>
    </div>
  );
}
