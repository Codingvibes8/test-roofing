import type { Metadata } from "next";
import Link from "next/link";
import {
  ChevronRight,
  Clock,
  FileText,
  House,
  Phone,
  ShieldCheck,
  Siren,
  Star,
  Timer,
} from "lucide-react";
import { Suspense } from "react";

import { BookingWizard } from "@/components/booking/BookingWizard";
import { siteConfig } from "@/data/siteData";

export const metadata: Metadata = {
  title: "Book a Roof Survey or Emergency Repair",
  description: `Book a roof survey, repair or emergency call-out online with ${siteConfig.name}. Live appointment availability, free written quotes and a 60-minute emergency response target across ${siteConfig.town} and Surrey.`,
  alternates: { canonical: "/book" },
  openGraph: {
    title: `Book a roof survey | ${siteConfig.name}`,
    description: `Five quick steps, live availability and a free written quote. Emergency call-outs 24/7 across ${siteConfig.town} and Surrey.`,
    url: `${siteConfig.url}/book`,
    siteName: siteConfig.name,
    locale: "en_GB",
    type: "website",
  },
};

const HERO_FACTS = [
  { icon: Timer, label: "60-minute emergency response target" },
  { icon: ShieldCheck, label: `${siteConfig.publicLiability} public liability cover` },
  { icon: FileText, label: "Free, no-obligation written quote" },
] as const;

const TRUST_STRIP = [
  {
    icon: Star,
    label: "Verified rating",
    value: `${siteConfig.rating} / 5 from ${siteConfig.reviewCount} reviews`,
  },
  {
    icon: ShieldCheck,
    label: "Public liability",
    value: `${siteConfig.publicLiability} cover`,
  },
  {
    icon: Clock,
    label: "Emergency line",
    value: "Answered 24/7 by a real roofer",
  },
  {
    icon: FileText,
    label: "No payment today",
    value: "Quote first, decide later",
  },
] as const;

function BookingWizardFallback() {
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

export default function BookPage() {
  return (
    <>
      {/* Hero */}
      <section className="on-dark relative overflow-hidden bg-ink-950 text-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-32 -top-40 h-[28rem] w-[28rem] rounded-full bg-brand-600/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-48 left-1/4 h-80 w-80 rounded-full bg-brand-500/10 blur-3xl"
        />

        <div className="relative mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
          <nav aria-label="Breadcrumb">
            <ol className="flex items-center gap-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-slate-400">
              <li>
                <Link
                  href="/"
                  className="inline-flex items-center gap-1.5 transition-colors hover:text-white"
                >
                  <House className="h-3 w-3" strokeWidth={1.75} aria-hidden="true" />
                  Home
                </Link>
              </li>
              <li aria-hidden="true">
                <ChevronRight className="h-3 w-3" strokeWidth={2} />
              </li>
              <li aria-current="page" className="text-brand-300">
                Book online
              </li>
            </ol>
          </nav>

          <div className="mt-6 grid items-end gap-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-12">
            <div className="max-w-2xl">
              <p className="inline-flex items-center gap-2 rounded-full bg-white/5 px-3 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-brand-300 ring-1 ring-inset ring-white/10">
                <span className="relative flex h-1.5 w-1.5" aria-hidden="true">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand-400 opacity-75" />
                  <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-brand-400" />
                </span>
                Online booking · 5 quick steps
              </p>

              <h1 className="mt-4 text-3xl font-bold leading-[1.08] tracking-[-0.03em] sm:text-4xl lg:text-5xl">
                Book your roof survey
                <span className="block text-brand-300">in under 90 seconds.</span>
              </h1>

              <p className="mt-4 max-w-xl text-sm leading-relaxed text-slate-300 sm:text-[15px]">
                Tell us what is happening with your roof and pick a live appointment slot.
                Emergency leaks jump the queue automatically — no account, no payment and no
                obligation today.
              </p>

              <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2.5">
                {HERO_FACTS.map((fact) => {
                  const Icon = fact.icon;
                  return (
                    <li
                      key={fact.label}
                      className="flex items-center gap-1.5 text-[11px] font-medium text-slate-300 sm:text-xs"
                    >
                      <Icon
                        className="h-3.5 w-3.5 shrink-0 text-brand-300"
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                      {fact.label}
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* Emergency call card */}
            <div className="w-full rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm sm:max-w-sm lg:w-64 lg:shrink-0">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.1em] text-red-300">
                <Siren className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                Active leak right now?
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                Don&apos;t wait on a form. Our 24/7 line is answered by a real roofer.
              </p>
              <a
                href={`tel:${siteConfig.phone}`}
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-full bg-brand-600 px-4 py-2.5 text-sm font-bold text-white transition-colors duration-200 hover:bg-brand-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-300 focus-visible:ring-offset-2 focus-visible:ring-offset-ink-950"
                aria-label={`Call the 24/7 emergency line on ${siteConfig.phoneDisplay}`}
              >
                <Phone className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                <span className="font-mono tracking-tight">{siteConfig.phoneDisplay}</span>
              </a>
              <p className="mt-2 text-center font-mono text-[10px] uppercase tracking-[0.12em] text-slate-400">
                24/7 emergency call-outs
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Trust strip */}
      <section aria-label="Booking assurances" className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6 lg:px-8">
          <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
            {TRUST_STRIP.map((item) => {
              const Icon = item.icon;
              return (
                <li
                  key={item.label}
                  className="flex items-center gap-2.5 rounded-xl border border-slate-100 bg-slate-50/60 px-3 py-2.5"
                >
                  <span
                    aria-hidden="true"
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-brand-600 shadow-sm"
                  >
                    <Icon className="h-4 w-4" strokeWidth={1.75} />
                  </span>
                  <span className="min-w-0">
                    <span className="block font-mono text-[9px] font-semibold uppercase leading-tight tracking-[0.12em] text-slate-500">
                      {item.label}
                    </span>
                    <span className="mt-0.5 block text-xs font-semibold leading-tight tracking-tight text-ink-950">
                      {item.value}
                    </span>
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* Wizard */}
      <section
        aria-labelledby="booking-form-heading"
        className="bg-surface/60 py-8 sm:py-10 lg:py-12"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 id="booking-form-heading" className="sr-only">
            Booking form
          </h2>

          <Suspense fallback={<BookingWizardFallback />}>
            <BookingWizard />
          </Suspense>

          <p className="mx-auto mt-8 max-w-2xl text-center text-xs leading-relaxed text-slate-500">
            Prefer to talk it through? Call{" "}
            <a
              href={`tel:${siteConfig.phone}`}
              className="font-semibold text-brand-700 underline decoration-brand-300 underline-offset-2 hover:text-brand-800"
            >
              {siteConfig.phoneDisplay}
            </a>{" "}
            or email{" "}
            <a
              href={`mailto:${siteConfig.email}`}
              className="font-semibold text-brand-700 underline decoration-brand-300 underline-offset-2 hover:text-brand-800"
            >
              {siteConfig.email}
            </a>
            . We cover {siteConfig.town}, {siteConfig.county} and the surrounding postcodes.
          </p>
        </div>
      </section>
    </>
  );
}
