"use client";

import {
  AlertTriangle,
  ArrowRight,
  CalendarDays,
  Check,
  CheckCircle2,
  Copy,
  Download,
  House,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  Clock,
  FileText,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { BookingReceipt } from "@/components/booking/BookingReceipt";
import { siteConfig } from "@/data/siteData";
import {
  ISSUE_FLAG_OPTIONS,
  SERVICE_OPTION_MAP,
  SERVICE_ZONE_OPTIONS,
  TIME_WINDOW_MAP,
  URGENCY_OPTION_MAP,
} from "@/lib/constants/booking-options";
import { formatLongDate } from "@/lib/booking/dates";
import { downloadBookingIcs } from "@/lib/booking/ics";
import type { BookingRecord } from "@/db/schema";

interface BookingConfirmationProps {
  booking: BookingRecord;
  onStartNew: () => void;
}

const PREPARATION_CHECKLIST = [
  "Clear access to the loft hatch and any roof access points.",
  "Move vehicles off the driveway where possible, or tell us about parking restrictions.",
  "Keep pets indoors while the surveyor is on site.",
  "Have any insurance claim reference or previous repair paperwork to hand.",
  "For active leaks: place a bucket and photograph the damp patch before we arrive.",
] as const;

const URGENCY_TONE: Record<BookingRecord["urgencyTier"], string> = {
  emergency: "bg-red-100 text-red-800 ring-red-200",
  priority: "bg-amber-100 text-amber-800 ring-amber-200",
  standard: "bg-ink-950 text-white ring-ink-950",
  routine: "bg-slate-100 text-slate-700 ring-slate-200",
};

export function BookingConfirmation({ booking, onStartNew }: BookingConfirmationProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [copied, setCopied] = useState(false);

  const service = SERVICE_OPTION_MAP[booking.serviceType];
  const urgency = URGENCY_OPTION_MAP[booking.urgencyTier];
  const windowOption = TIME_WINDOW_MAP[booking.timeWindow];
  const zone = SERVICE_ZONE_OPTIONS[booking.serviceZone];
  const isEmergency = booking.urgencyTier === "emergency";
  const firstName = booking.customerName.trim().split(/\s+/)[0] ?? booking.customerName;

  const fullAddress = [booking.addressLine1, booking.addressLine2, booking.city, booking.postcode]
    .filter((part): part is string => Boolean(part && part.trim()))
    .join(", ");

  const arrivalLabel =
    booking.timeWindow === "priority_dispatch"
      ? "Urgent Priority Dispatch — within 24 hours"
      : `${windowOption.label}, ${windowOption.start}–${windowOption.end}`;

  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
  }, []);

  async function handleCopyReference() {
    try {
      await navigator.clipboard.writeText(booking.bookingRef);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      /* Clipboard permissions can be denied; the reference remains visible. */
    }
  }

  return (
    <section
      aria-labelledby="confirmation-heading"
      className="mx-auto max-w-5xl"
      data-testid="booking-confirmation"
    >
      {/* Confirmation hero */}
      <div className="on-dark relative overflow-hidden rounded-3xl bg-ink-950 p-6 text-white shadow-2xl shadow-ink-950/20 sm:p-10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-brand-600/25 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-28 -left-20 h-64 w-64 rounded-full bg-brand-500/10 blur-3xl"
        />

        <div className="relative">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.1em] text-emerald-300 ring-1 ring-inset ring-emerald-400/30">
              <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
              Booking confirmed
            </span>
            {isEmergency ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-red-500/20 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.1em] text-red-200 ring-1 ring-inset ring-red-400/30">
                <AlertTriangle className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                Priority dispatch
              </span>
            ) : null}
          </div>

          <h1
            ref={headingRef}
            id="confirmation-heading"
            tabIndex={-1}
            className="mt-4 max-w-2xl text-3xl font-bold leading-tight tracking-[-0.03em] outline-none sm:text-4xl"
          >
            {isEmergency ? `We're on it, ${firstName}.` : `You're in the diary, ${firstName}.`}
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-[15px]">
            {isEmergency
              ? "Your emergency request is locked in and flagged for priority dispatch. A coordinator will call you within 60 minutes during operating hours."
              : "Your survey is confirmed. Keep your booking reference handy — we've also emailed the details to you."}
          </p>

          {/* Reference */}
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <div className="rounded-xl border border-white/15 bg-white/5 px-4 py-3">
              <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                Booking reference
              </p>
              <p className="mt-1 font-mono text-2xl font-bold tracking-[0.04em] text-white">
                {booking.bookingRef}
              </p>
            </div>
            <button
              type="button"
              onClick={handleCopyReference}
              className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/5 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-300 focus-visible:ring-offset-2 focus-visible:ring-offset-ink-950"
              aria-label={`Copy booking reference ${booking.bookingRef}`}
            >
              {copied ? (
                <Check className="h-3.5 w-3.5 text-emerald-300" strokeWidth={2.5} aria-hidden="true" />
              ) : (
                <Copy className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
              )}
              {copied ? "Copied" : "Copy reference"}
            </button>
            <span aria-live="polite" className="sr-only">
              {copied ? "Booking reference copied to clipboard" : ""}
            </span>
          </div>

          <p className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-slate-300">
            <Mail className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-300" strokeWidth={1.75} aria-hidden="true" />
            {booking.emailSent ? (
              <span>
                Confirmation email sent to{" "}
                <strong className="font-semibold text-white">{booking.customerEmail}</strong>.
              </span>
            ) : (
              <span>
                We couldn&apos;t send the confirmation email just now, but your booking is safely
                saved. We&apos;ll confirm by{" "}
                <strong className="font-semibold text-white">
                  {booking.preferredContact === "email"
                    ? "email"
                    : booking.preferredContact === "sms"
                      ? "text message"
                      : "phone"}
                </strong>
                .
              </span>
            )}
          </p>

          {/* Quick facts */}
          <dl className="mt-7 grid gap-4 border-t border-white/10 pt-6 sm:grid-cols-3">
            <div>
              <dt className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                <CalendarDays className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                Date
              </dt>
              <dd className="mt-1.5 text-sm font-semibold leading-snug text-white">
                {formatLongDate(booking.scheduledDate)}
              </dd>
            </div>
            <div>
              <dt className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                <Clock className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                Arrival
              </dt>
              <dd className="mt-1.5 text-sm font-semibold leading-snug text-white">
                {arrivalLabel}
              </dd>
            </div>
            <div>
              <dt className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                <House className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                Service
              </dt>
              <dd className="mt-1.5 text-sm font-semibold leading-snug text-white">
                {service.title}
              </dd>
            </div>
          </dl>
        </div>
      </div>

      {isEmergency ? (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-red-200 bg-red-50 p-4 sm:p-5">
          <div className="flex items-start gap-3">
            <AlertTriangle
              className="mt-0.5 h-5 w-5 shrink-0 text-red-700"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <div>
              <p className="text-sm font-bold text-red-900">Water entering the property now?</p>
              <p className="mt-0.5 text-xs leading-relaxed text-red-800">
                Don&apos;t wait for the callback — our 24/7 emergency line is staffed around the clock.
              </p>
            </div>
          </div>
          <a
            href={`tel:${siteConfig.phone}`}
            className="inline-flex items-center gap-2 rounded-full bg-red-700 px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-red-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-2"
          >
            <Phone className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
            <span className="font-mono tracking-tight">{siteConfig.phoneDisplay}</span>
          </a>
        </div>
      ) : null}

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
        {/* Left column */}
        <div className="space-y-6">
          <section
            aria-labelledby="appointment-heading"
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
          >
            <div className="flex items-start justify-between gap-3">
              <h2 id="appointment-heading" className="text-base font-bold tracking-tight text-ink-950">
                Your appointment
              </h2>
              <span
                className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.08em] ring-1 ring-inset ${URGENCY_TONE[booking.urgencyTier]}`}
              >
                {urgency.label} tier
              </span>
            </div>

            <div className="mt-4 flex items-start gap-3 rounded-xl bg-brand-50 p-4 ring-1 ring-inset ring-brand-100">
              <span
                aria-hidden="true"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-600 text-white shadow-sm shadow-brand-900/20"
              >
                <CalendarDays className="h-5 w-5" strokeWidth={1.75} />
              </span>
              <div>
                <p className="text-base font-bold text-ink-950">
                  {formatLongDate(booking.scheduledDate)}
                </p>
                <p className="mt-0.5 text-sm font-medium text-brand-800">{arrivalLabel}</p>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">{urgency.description}</p>
              </div>
            </div>

            <div className="mt-4 flex items-start gap-3">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" strokeWidth={1.75} aria-hidden="true" />
              <div>
                <p className="text-sm font-semibold leading-snug text-ink-950">{fullAddress}</p>
                <p className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.06em] text-emerald-800 ring-1 ring-inset ring-emerald-200">
                  <ShieldCheck className="h-3 w-3" strokeWidth={2} aria-hidden="true" />
                  {zone.label}
                </p>
              </div>
            </div>

            <div className="mt-5 border-t border-slate-100 pt-5">
              <h3 className="mb-3 text-sm font-bold tracking-tight text-ink-950">
                Full booking summary
              </h3>
              <BookingReceipt data={booking} />
            </div>

            {booking.issueFlags.length > 0 ? (
              <div className="mt-4 border-t border-slate-100 pt-4">
                <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500">
                  Issues reported
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {booking.issueFlags.map((flag) => (
                    <span
                      key={flag}
                      className="rounded-md bg-slate-100 px-2 py-1 text-[11px] font-semibold text-slate-700"
                    >
                      {ISSUE_FLAG_OPTIONS.find((option) => option.value === flag)?.label ?? flag}
                    </span>
                  ))}
                </div>
              </div>
            ) : null}

            {booking.notes ? (
              <div className="mt-4 rounded-xl bg-slate-50 p-3.5">
                <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500">
                  Your notes
                </p>
                <p className="mt-1.5 whitespace-pre-line text-xs leading-relaxed text-slate-700">
                  {booking.notes}
                </p>
              </div>
            ) : null}
          </section>

          <section
            aria-labelledby="checklist-heading"
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
          >
            <div className="flex items-center gap-2.5">
              <span
                aria-hidden="true"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-brand-600"
              >
                <FileText className="h-4 w-4" strokeWidth={1.75} />
              </span>
              <h2 id="checklist-heading" className="text-base font-bold tracking-tight text-ink-950">
                Before we arrive
              </h2>
            </div>
            <ul className="mt-4 space-y-2.5">
              {PREPARATION_CHECKLIST.map((item) => (
                <li key={item} className="flex items-start gap-2.5 text-sm leading-relaxed text-slate-700">
                  <span
                    aria-hidden="true"
                    className="mt-1 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700"
                  >
                    <Check className="h-2.5 w-2.5" strokeWidth={3} />
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        {/* Right column */}
        <div className="space-y-6">
          <section
            aria-labelledby="actions-heading"
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
          >
            <h2 id="actions-heading" className="text-base font-bold tracking-tight text-ink-950">
              Save the date
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Download a calendar file with your booking reference, address and arrival window.
            </p>

            <button
              type="button"
              onClick={() => downloadBookingIcs(booking)}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-brand-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-brand-600/20 transition-all duration-200 hover:bg-brand-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2 active:scale-[0.99]"
            >
              <Download className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
              Add to calendar (.ics)
            </button>

            <div className="mt-3 grid grid-cols-2 gap-2.5">
              <a
                href={`tel:${siteConfig.phone}`}
                className="inline-flex items-center justify-center gap-2 rounded-full border border-slate-300 bg-white px-3 py-2.5 text-xs font-semibold text-ink-950 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2"
              >
                <Phone className="h-3.5 w-3.5 text-brand-600" strokeWidth={1.75} aria-hidden="true" />
                Call us
              </a>
              <a
                href={`mailto:${siteConfig.email}?subject=${encodeURIComponent(
                  `Booking ${booking.bookingRef} — change request`
                )}`}
                className="inline-flex items-center justify-center gap-2 rounded-full border border-slate-300 bg-white px-3 py-2.5 text-xs font-semibold text-ink-950 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2"
              >
                <Mail className="h-3.5 w-3.5 text-brand-600" strokeWidth={1.75} aria-hidden="true" />
                Email us
              </a>
            </div>

            <p className="mt-3 text-center text-[11px] leading-relaxed text-slate-500">
              Need to change or cancel? Quote your reference{" "}
              <span className="font-mono font-semibold text-slate-700">{booking.bookingRef}</span>.
            </p>
          </section>

          <section
            aria-labelledby="next-steps-heading"
            className="on-dark relative overflow-hidden rounded-2xl bg-ink-950 p-5 text-white shadow-xl shadow-ink-950/15 sm:p-6"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-14 -top-14 h-40 w-40 rounded-full bg-brand-600/20 blur-2xl"
            />
            <div className="relative">
              <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-brand-300">
                No obligation
              </p>
              <h2 id="next-steps-heading" className="mt-1 text-lg font-bold tracking-tight">
                What happens next
              </h2>

              <ol className="mt-4 space-y-4">
                {[
                  {
                    title: "We confirm your arrival time",
                    description: `By ${booking.preferredContact === "email" ? "email" : booking.preferredContact === "sms" ? "text" : "phone"} — usually within ${urgency.sla.replace("Target response within ", "")}.`,
                  },
                  {
                    title: "Surveyor inspects the roof",
                    description: "Fully insured, vetted surveyors document the issue with photos.",
                  },
                  {
                    title: "You get a written quote",
                    description: "Clear, fixed pricing with no pressure and no obligation to proceed.",
                  },
                ].map((step, index) => (
                  <li key={step.title} className="flex items-start gap-3">
                    <span
                      aria-hidden="true"
                      className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-600 font-mono text-[11px] font-bold text-white"
                    >
                      {index + 1}
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-white">{step.title}</p>
                      <p className="mt-0.5 text-xs leading-relaxed text-slate-300">{step.description}</p>
                    </div>
                  </li>
                ))}
              </ol>

              <div className="mt-5 rounded-xl border border-white/10 bg-white/5 p-3.5 text-xs leading-relaxed text-slate-300">
                <strong className="font-semibold text-white">Fully insured &amp; vetted surveyors.</strong>{" "}
                Public liability cover to {siteConfig.publicLiability}. Workmanship guarantee up to
                25 years.
              </div>
            </div>
          </section>
        </div>
      </div>

      {/* Footer actions */}
      <div className="mt-8 flex flex-col-reverse items-stretch justify-between gap-3 border-t border-slate-200 pt-6 sm:flex-row sm:items-center">
        <Link
          href="/"
          className="inline-flex items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-100 hover:text-ink-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2"
        >
          <House className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          Back to homepage
        </Link>
        <button
          type="button"
          onClick={onStartNew}
          className="inline-flex items-center justify-center gap-2 rounded-full border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-ink-950 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2"
        >
          Book another roof
          <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
