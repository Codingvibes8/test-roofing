"use client";

import { Check } from "lucide-react";

import { StepHeader } from "@/components/booking/steps/StepHeader";
import type { StepBaseProps } from "@/components/booking/steps/types";
import { FieldError, FieldLabel, inputClass } from "@/components/booking/ui/Field";
import { RadioCardGroup, type RadioCardOption } from "@/components/booking/ui/RadioCardGroup";
import {
  BUILDING_HEIGHT_OPTIONS,
  ROOF_MATERIAL_OPTIONS,
  getIssueFlagsForService,
  type BuildingHeight,
  type RoofMaterial,
} from "@/lib/constants/booking-options";

const HEIGHT_ICONS: Readonly<Record<BuildingHeight, NonNullable<RadioCardOption<BuildingHeight>["icon"]>>> = {
  one_storey: "Ruler",
  two_storey: "Layers",
  three_plus: "Building2",
  difficult_access: "HardHat",
};

export function StepPropertyProfile({
  draft,
  errors,
  update,
  headingRef,
}: StepBaseProps) {
  const issueOptions = draft.serviceType ? getIssueFlagsForService(draft.serviceType) : [];
  const notesError = errors.notes?.[0];

  const materialOptions: readonly RadioCardOption<RoofMaterial>[] = ROOF_MATERIAL_OPTIONS.map(
    (option) => ({
      value: option.value,
      title: option.label,
      description: option.description,
    })
  );

  const heightOptions: readonly RadioCardOption<BuildingHeight>[] = BUILDING_HEIGHT_OPTIONS.map(
    (option) => ({
      value: option.value,
      title: option.label,
      description: option.description,
      icon: HEIGHT_ICONS[option.value],
    })
  );

  function toggleIssue(flag: (typeof issueOptions)[number]["value"], checked: boolean) {
    const nextFlags = checked
      ? [...draft.issueFlags, flag]
      : draft.issueFlags.filter((value) => value !== flag);

    update({ issueFlags: nextFlags });
  }

  return (
    <div>
      <StepHeader
        step={2}
        title="Tell us about the roof"
        description="A few details help us send the right surveyor, ladder and access equipment first time."
        headingRef={headingRef}
      />

      <div className="mt-7 space-y-8">
        <section aria-labelledby="material-heading">
          <div className="mb-3">
            <h3 id="material-heading" className="text-base font-bold tracking-tight text-ink-950">
              Roof material
            </h3>
            <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
              A best guess is fine — our surveyor will confirm on site.
            </p>
          </div>

          <RadioCardGroup
            name="roofMaterial"
            label="Roof material"
            value={draft.roofMaterial}
            onChange={(value) => update({ roofMaterial: value })}
            options={materialOptions}
            columns={2}
            density="compact"
            error={errors.roofMaterial?.[0]}
          />
        </section>

        <section aria-labelledby="height-heading">
          <div className="mb-3">
            <h3 id="height-heading" className="text-base font-bold tracking-tight text-ink-950">
              Building height &amp; access
            </h3>
            <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
              This determines whether we need specialist access or scaffolding.
            </p>
          </div>

          <RadioCardGroup
            name="buildingHeight"
            label="Building height and access"
            value={draft.buildingHeight}
            onChange={(value) => update({ buildingHeight: value })}
            options={heightOptions}
            columns={2}
            density="compact"
            error={errors.buildingHeight?.[0]}
          />
        </section>

        <section aria-labelledby="issues-heading">
          <div className="mb-3">
            <h3 id="issues-heading" className="text-base font-bold tracking-tight text-ink-950">
              What are you seeing?
            </h3>
            <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
              Select all that apply. These flags tell the crew what to expect before they arrive.
            </p>
          </div>

          {issueOptions.length > 0 ? (
            <fieldset
              aria-label="Reported issues"
              aria-invalid={errors.issueFlags ? true : undefined}
              aria-describedby={errors.issueFlags ? "issueFlags-error" : undefined}
              className="rounded-xl"
            >
              <legend className="sr-only">Reported issues</legend>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {issueOptions.map((option) => {
                  const checked = draft.issueFlags.includes(option.value);

                  return (
                    <label
                      key={option.value}
                      className={`group flex cursor-pointer items-start gap-3 rounded-xl border-2 p-3.5 transition-all duration-200 focus-within:ring-2 focus-within:ring-brand-600 focus-within:ring-offset-2 ${
                        checked
                          ? "border-brand-600 bg-brand-50/70"
                          : "border-slate-200 bg-white hover:border-brand-300 hover:bg-slate-50"
                      }`}
                    >
                      <input
                        type="checkbox"
                        name="issueFlags"
                        value={option.value}
                        checked={checked}
                        onChange={(event) => toggleIssue(option.value, event.target.checked)}
                        className="sr-only"
                      />
                      <span
                        aria-hidden="true"
                        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2 transition-colors duration-150 ${
                          checked
                            ? "border-brand-600 bg-brand-600 text-white"
                            : "border-slate-300 bg-white text-transparent"
                        }`}
                      >
                        <Check className="h-3 w-3" strokeWidth={3} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-1.5 text-sm font-semibold leading-snug text-ink-950">
                          {option.label}
                          {option.urgent ? (
                            <span className="rounded-full bg-red-100 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-[0.06em] text-red-800">
                              Urgent
                            </span>
                          ) : null}
                        </span>
                        <span className="mt-0.5 block text-xs leading-relaxed text-slate-600">
                          {option.description}
                        </span>
                      </span>
                    </label>
                  );
                })}
              </div>
              <FieldError id="issueFlags-error" message={errors.issueFlags?.[0]} />
            </fieldset>
          ) : (
            <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs leading-relaxed text-slate-600">
              <span aria-hidden="true" className="text-brand-700">
                <Check className="h-4 w-4" />
              </span>
              Go back to step 1 and choose a service, and we&apos;ll show the relevant issue options.
            </div>
          )}
        </section>

        <section aria-labelledby="notes-heading">
          <div className="mb-2">
            <h3 id="notes-heading" className="text-base font-bold tracking-tight text-ink-950">
              Anything else we should know?
            </h3>
            <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
              Access notes, parking, pets, previous repairs or when the leak started.
            </p>
          </div>

          <FieldLabel htmlFor="notes" optional>
            Notes for the surveyor
          </FieldLabel>
          <textarea
            id="notes"
            name="notes"
            rows={4}
            maxLength={1000}
            value={draft.notes}
            onChange={(event) => update({ notes: event.target.value })}
            aria-invalid={notesError ? true : undefined}
            aria-describedby={notesError ? "notes-error" : "notes-hint"}
            placeholder="e.g. Water comes through the back bedroom ceiling when it rains. The chimney flashing looks cracked."
            className={`${inputClass(Boolean(notesError))} resize-y`}
          />
          <div className="mt-1.5 flex items-start justify-between gap-3">
            <p id="notes-hint" className="text-xs leading-relaxed text-slate-500">
              Optional — but the more detail, the more accurate the first visit.
            </p>
            <span className="shrink-0 font-mono text-[10px] tabular-nums text-slate-400">
              {draft.notes.length}/1000
            </span>
          </div>
          <FieldError id="notes-error" message={notesError} />
        </section>
      </div>
    </div>
  );
}
