import { Lock, Phone, ShieldCheck, Star } from "lucide-react";

import { BookingReceipt } from "@/components/booking/BookingReceipt";
import { BookingIcon } from "@/components/booking/ui/icons";
import { siteConfig } from "@/data/siteData";
import {
  BOOKING_STEPS,
  TRUST_BADGES,
  type ServiceZone,
} from "@/lib/constants/booking-options";
import type { BookingDraft } from "@/lib/validations/booking";

interface BookingSummarySidebarProps {
  draft: BookingDraft;
  currentStep: 1 | 2 | 3 | 4 | 5;
  serviceZone?: ServiceZone;
}

export function BookingSummarySidebar({
  draft,
  currentStep,
  serviceZone,
}: BookingSummarySidebarProps) {
  const stepDefinition = BOOKING_STEPS[currentStep - 1];

  return (
    <aside aria-label="Booking summary and trust information" className="space-y-5 lg:sticky lg:top-24">
      {/* Live summary card */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-brand-700">
              Live summary
            </p>
            <h2 className="mt-1 text-lg font-bold tracking-tight text-ink-950">
              Your booking
            </h2>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.08em] text-emerald-800 ring-1 ring-inset ring-emerald-200">
            <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            Auto-saved
          </span>
        </div>

        <div className="mt-3 flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-600">
          <span className="font-medium">
            Step {currentStep} of {BOOKING_STEPS.length}
          </span>
          <span className="truncate pl-3 text-right font-semibold text-ink-900">
            {stepDefinition.title}
          </span>
        </div>

        <div className="mt-4">
          <BookingReceipt data={draft} />
        </div>

        {serviceZone === "extended" ? (
          <p className="mt-4 rounded-xl bg-amber-50 px-3 py-2.5 text-xs leading-relaxed text-amber-900 ring-1 ring-inset ring-amber-200">
            <strong className="font-semibold">Extended zone:</strong> a £35 call-out fee applies,
            waived in full if you proceed with the work.
          </p>
        ) : null}

        <p className="mt-4 flex items-center gap-1.5 border-t border-slate-100 pt-3 text-[11px] leading-relaxed text-slate-500">
          <Lock className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          No payment today. Your progress is saved in this browser tab.
        </p>
      </section>

      {/* Trust rail */}
      <section className="on-dark relative overflow-hidden rounded-2xl bg-ink-950 p-5 text-white shadow-xl shadow-ink-950/15">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full bg-brand-600/20 blur-2xl"
        />
        <div className="relative">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-brand-300">
                Why book with Apex
              </p>
              <h2 className="mt-1 text-lg font-bold tracking-tight">
                Trusted on {siteConfig.reviewCount}+ roofs
              </h2>
            </div>
            <div className="shrink-0 rounded-xl bg-white/10 px-3 py-2 text-right">
              <div className="flex items-center justify-end gap-1 text-amber-300" aria-hidden="true">
                {Array.from({ length: 5 }).map((_, index) => (
                  <Star key={index} className="h-3 w-3 fill-current" strokeWidth={0} />
                ))}
              </div>
              <p className="mt-1 font-mono text-xs font-semibold text-white">
                {siteConfig.rating.toFixed(1)} / 5.0
              </p>
            </div>
          </div>

          <dl className="mt-5 space-y-3.5">
            {TRUST_BADGES.map((badge) => (
              <div key={badge.label} className="flex items-start gap-3">
                <span
                  aria-hidden="true"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/10 text-brand-300"
                >
                  <BookingIcon name={badge.icon} className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <dt className="font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-slate-400">
                    {badge.label}
                  </dt>
                  <dd className="mt-0.5 text-sm font-semibold leading-snug text-white">
                    {badge.value}
                  </dd>
                </div>
              </div>
            ))}
          </dl>

          <div className="mt-5 rounded-xl border border-white/10 bg-white/5 p-3.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-white">
              <ShieldCheck className="h-4 w-4 text-brand-300" strokeWidth={1.75} aria-hidden="true" />
              Active leak? Don&apos;t wait on a form.
            </div>
            <a
              href={`tel:${siteConfig.phone}`}
              className="mt-2.5 flex w-full items-center justify-center gap-2 rounded-full bg-brand-600 px-4 py-2.5 text-sm font-bold text-white transition-colors duration-200 hover:bg-brand-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-300 focus-visible:ring-offset-2 focus-visible:ring-offset-ink-950"
              aria-label={`Call the 24/7 emergency line on ${siteConfig.phoneDisplay}`}
            >
              <Phone className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
              <span className="font-mono tracking-tight">{siteConfig.phoneDisplay}</span>
            </a>
            <p className="mt-2 text-center text-[11px] text-slate-400">
              24/7 emergency call-outs
            </p>
          </div>
        </div>
      </section>
    </aside>
  );
}
