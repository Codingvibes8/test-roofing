"use client";

import { AlertTriangle, CheckCircle2, Info, MapPin, Phone } from "lucide-react";

import { StepHeader } from "@/components/booking/steps/StepHeader";
import type { StepBaseProps } from "@/components/booking/steps/types";
import { FieldError, FieldLabel, inputClass } from "@/components/booking/ui/Field";
import { siteConfig } from "@/data/siteData";
import { SERVICE_ZONE_OPTIONS } from "@/lib/constants/booking-options";
import { formatPostcode, isValidUkPostcode, resolveServiceZone } from "@/lib/booking/service-area";

export function StepLocation({ draft, errors, update, headingRef }: StepBaseProps) {
  const normalized = draft.postcode.trim().toUpperCase();
  const validPostcode = isValidUkPostcode(normalized);
  const resolvedZone = validPostcode ? resolveServiceZone(normalized) : null;

  const postcodeError = errors.postcode?.[0];
  const zoneError = errors.serviceZone?.[0];
  const addressLine1Error = errors.addressLine1?.[0];
  const addressLine2Error = errors.addressLine2?.[0];
  const cityError = errors.city?.[0];

  function handlePostcodeChange(raw: string) {
    const cleaned = raw.toUpperCase().replace(/[^A-Z0-9 ]/g, "");
    const valid = isValidUkPostcode(cleaned);
    const zone = valid ? resolveServiceZone(cleaned) : null;

    update({
      postcode: cleaned,
      serviceZone: zone === "primary" || zone === "extended" ? zone : undefined,
    });
  }

  function handlePostcodeBlur() {
    if (!isValidUkPostcode(draft.postcode)) return;
    const formatted = formatPostcode(draft.postcode);
    const zone = resolveServiceZone(formatted);
    const nextZone = zone === "primary" || zone === "extended" ? zone : undefined;

    /* Only write when formatting/zone actually changed, so blurring a field
       that holds a server-side error does not clear that error. */
    if (formatted === draft.postcode && nextZone === draft.serviceZone) return;

    update({
      postcode: formatted,
      serviceZone: nextZone,
    });
  }

  return (
    <div>
      <StepHeader
        step={3}
        title="Where do you need us?"
        description="We check your postcode instantly against our coverage zone. Surveys are free in the primary zone; extended-zone call-outs are waived if you go ahead."
        headingRef={headingRef}
      />

      <div className="mt-7 space-y-6">
        {/* Postcode + live zone result */}
        <div>
          <FieldLabel htmlFor="postcode" required>
            Postcode
          </FieldLabel>
          <div className="relative">
            <MapPin
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <input
              id="postcode"
              name="postcode"
              type="text"
              inputMode="text"
              autoComplete="postal-code"
              autoCapitalize="characters"
              spellCheck={false}
              maxLength={10}
              placeholder="GU1 3HJ"
              value={draft.postcode}
              onChange={(event) => handlePostcodeChange(event.target.value)}
              onBlur={handlePostcodeBlur}
              aria-invalid={postcodeError ? true : undefined}
              aria-describedby={`postcode-zone-status${postcodeError ? " postcode-error" : ""}`}
              className={`${inputClass(Boolean(postcodeError))} pl-10 font-mono uppercase tracking-wide`}
            />
          </div>
          <FieldError id="postcode-error" message={postcodeError} />

          <div id="postcode-zone-status" aria-live="polite" className="mt-3">
            {normalized.length === 0 ? (
              <div className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-xs leading-relaxed text-slate-600">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" strokeWidth={1.75} aria-hidden="true" />
                <span>
                  We cover Guildford, Surrey and surrounding areas. Enter your postcode to check
                  your zone instantly.
                </span>
              </div>
            ) : resolvedZone === "primary" ? (
              <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-3">
                <CheckCircle2
                  className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <div>
                  <p className="text-sm font-bold text-emerald-900">
                    {SERVICE_ZONE_OPTIONS.primary.headline}
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-emerald-800">
                    {SERVICE_ZONE_OPTIONS.primary.description}
                  </p>
                </div>
              </div>
            ) : resolvedZone === "extended" ? (
              <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3">
                <AlertTriangle
                  className="mt-0.5 h-5 w-5 shrink-0 text-amber-700"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <div>
                  <p className="text-sm font-bold text-amber-900">
                    {SERVICE_ZONE_OPTIONS.extended.headline}
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-amber-800">
                    {SERVICE_ZONE_OPTIONS.extended.description}
                  </p>
                </div>
              </div>
            ) : resolvedZone === "outside" ? (
              <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3">
                <AlertTriangle
                  className="mt-0.5 h-5 w-5 shrink-0 text-red-700"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <div>
                  <p className="text-sm font-bold text-red-900">Outside our online service area</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-red-800">
                    We normally cover GU, RH, KT, CR, SM, TW and surrounding areas. For larger
                    commercial work we may still be able to help — call{" "}
                    <a
                      href={`tel:${siteConfig.phone}`}
                      className="font-semibold underline decoration-red-300 underline-offset-2 hover:text-red-950"
                    >
                      {siteConfig.phoneDisplay}
                    </a>
                    .
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-xs leading-relaxed text-slate-600">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" strokeWidth={1.75} aria-hidden="true" />
                <span>Keep typing — enter a full UK postcode (for example GU1 3HJ) to check coverage.</span>
              </div>
            )}
          </div>

          <FieldError id="serviceZone-error" message={zoneError} />
        </div>

        {/* Street address */}
        <div className="space-y-4 border-t border-slate-100 pt-6">
          <div>
            <h3 className="text-base font-bold tracking-tight text-ink-950">Property address</h3>
            <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
              Used only to route the right crew and confirm your service zone.
            </p>
          </div>

          <div>
            <FieldLabel htmlFor="addressLine1" required>
              Address line 1
            </FieldLabel>
            <input
              id="addressLine1"
              name="addressLine1"
              type="text"
              autoComplete="address-line1"
              placeholder="124 High Street"
              value={draft.addressLine1}
              onChange={(event) => update({ addressLine1: event.target.value })}
              aria-invalid={addressLine1Error ? true : undefined}
              aria-describedby={addressLine1Error ? "addressLine1-error" : undefined}
              className={inputClass(Boolean(addressLine1Error))}
            />
            <FieldError id="addressLine1-error" message={addressLine1Error} />
          </div>

          <div>
            <FieldLabel htmlFor="addressLine2" optional>
              Address line 2
            </FieldLabel>
            <input
              id="addressLine2"
              name="addressLine2"
              type="text"
              autoComplete="address-line2"
              placeholder="Flat, unit or building name"
              value={draft.addressLine2}
              onChange={(event) => update({ addressLine2: event.target.value })}
              aria-invalid={addressLine2Error ? true : undefined}
              aria-describedby={addressLine2Error ? "addressLine2-error" : undefined}
              className={inputClass(Boolean(addressLine2Error))}
            />
            <FieldError id="addressLine2-error" message={addressLine2Error} />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <FieldLabel htmlFor="city" required>
                Town / city
              </FieldLabel>
              <input
                id="city"
                name="city"
                type="text"
                autoComplete="address-level2"
                placeholder="Guildford"
                value={draft.city}
                onChange={(event) => update({ city: event.target.value })}
                aria-invalid={cityError ? true : undefined}
                aria-describedby={cityError ? "city-error" : undefined}
                className={inputClass(Boolean(cityError))}
              />
              <FieldError id="city-error" message={cityError} />
            </div>
            <div>
              <FieldLabel htmlFor="country-readonly">Country</FieldLabel>
              <input
                id="country-readonly"
                type="text"
                value="United Kingdom"
                readOnly
                aria-readonly="true"
                className={`${inputClass(false)} cursor-default bg-slate-50 text-slate-500`}
              />
            </div>
          </div>
        </div>

        <p className="flex items-start gap-2.5 rounded-xl bg-slate-50 px-3.5 py-3 text-xs leading-relaxed text-slate-600">
          <Phone className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-600" strokeWidth={1.75} aria-hidden="true" />
          <span>
            Extended zone? The {SERVICE_ZONE_OPTIONS.extended.calloutFee} — you&apos;ll see it
            confirmed in your written quote before anything is charged.
          </span>
        </p>
      </div>
    </div>
  );
}
