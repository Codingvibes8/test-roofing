"use client";

import { Phone, Siren } from "lucide-react";

import { StepHeader } from "@/components/booking/steps/StepHeader";
import type { StepBaseProps } from "@/components/booking/steps/types";
import { RadioCardGroup, type RadioCardOption } from "@/components/booking/ui/RadioCardGroup";
import { siteConfig } from "@/data/siteData";
import {
  PROPERTY_TYPE_OPTIONS,
  SERVICE_OPTIONS,
  type PropertyType,
  type ServiceType,
} from "@/lib/constants/booking-options";

interface StepServiceTriageProps extends StepBaseProps {
  onServiceChange: (serviceType: ServiceType) => void;
}

const SERVICE_BADGE_TONES: Readonly<
  Record<ServiceType, NonNullable<RadioCardOption<ServiceType>["badgeTone"]>>
> = {
  emergency_leak: "danger",
  full_replacement: "default",
  targeted_repair: "warning",
  routine_inspection: "success",
};

export function StepServiceTriage({
  draft,
  errors,
  update,
  onServiceChange,
  headingRef,
}: StepServiceTriageProps) {
  const serviceOptions: readonly RadioCardOption<ServiceType>[] = SERVICE_OPTIONS.map((option) => ({
    value: option.value,
    title: option.title,
    description: option.description,
    icon: option.icon,
    badge: option.badge,
    badgeTone: SERVICE_BADGE_TONES[option.value],
  }));

  const propertyOptions: readonly RadioCardOption<PropertyType>[] = PROPERTY_TYPE_OPTIONS.map(
    (option) => ({
      value: option.value,
      title: option.title,
      description: option.description,
      icon: option.icon,
    })
  );

  const isEmergency = draft.serviceType === "emergency_leak";

  return (
    <div>
      <StepHeader
        step={1}
        title="What's happening with your roof?"
        description="Pick the closest match. We'll weight the schedule and send the right specialist — emergency requests jump the queue."
        headingRef={headingRef}
      />

      <div className="mt-7 space-y-8">
        <section aria-labelledby="service-heading">
          <div className="mb-3">
            <h3 id="service-heading" className="text-base font-bold tracking-tight text-ink-950">
              Service &amp; urgency
            </h3>
            <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
              Choose one. You can add more detail on the next step.
            </p>
          </div>

          <RadioCardGroup
            name="serviceType"
            label="Service and urgency"
            value={draft.serviceType}
            onChange={onServiceChange}
            options={serviceOptions}
            columns={2}
            error={errors.serviceType?.[0]}
          />

          <div aria-live="polite">
            {isEmergency ? (
              <div className="mt-4 flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4">
                <span
                  aria-hidden="true"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-red-600 text-white shadow-sm shadow-red-900/20"
                >
                  <Siren className="h-5 w-5" strokeWidth={1.75} />
                </span>
                <div>
                  <p className="text-sm font-bold text-red-900">Priority dispatch activated</p>
                  <p className="mt-1 text-xs leading-relaxed text-red-800">
                    Your request is weighted for same-day or 24-hour slots, Sunday call-outs are
                    unlocked, and the on-call crew is alerted the moment you confirm.
                  </p>
                </div>
              </div>
            ) : null}
          </div>
        </section>

        <section aria-labelledby="property-heading">
          <div className="mb-3">
            <h3 id="property-heading" className="text-base font-bold tracking-tight text-ink-950">
              Property type
            </h3>
            <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
              Commercial jobs are routed to our industrial roofing team.
            </p>
          </div>

          <RadioCardGroup
            name="propertyType"
            label="Property type"
            value={draft.propertyType}
            onChange={(value) => update({ propertyType: value })}
            options={propertyOptions}
            columns={2}
            density="compact"
            error={errors.propertyType?.[0]}
          />
        </section>

        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-xl bg-slate-50 px-3.5 py-3 text-xs leading-relaxed text-slate-600">
          <Phone className="h-3.5 w-3.5 text-brand-600" strokeWidth={1.75} aria-hidden="true" />
          Not sure which one fits?{' '}
          <a
            href={`tel:${siteConfig.phone}`}
            className="font-semibold text-brand-700 underline decoration-brand-300 underline-offset-2 hover:text-brand-800"
          >
            Call {siteConfig.phoneDisplay}
          </a>
          <span className="text-slate-400">·</span>
          <span>24/7 emergency line</span>
        </p>
      </div>
    </div>
  );
}
