import {
  EXTENDED_POSTCODE_AREAS,
  PRIMARY_POSTCODE_AREAS,
  SERVICE_ZONE_OPTIONS,
  type ServiceZone,
  type ServiceZoneResult,
} from "@/lib/constants/booking-options";

/**
 * UK postcode handling and service-radius resolution.
 *
 * The outward area (the leading letters, e.g. `GU` in `GU1 3HJ`) is matched
 * against the configured coverage lists. The server always recalculates the
 * zone rather than trusting the client payload.
 */

export const UK_POSTCODE_PATTERN =
  /^(GIR\s?0AA|[A-PR-UWYZ][A-HK-Y]?\d[A-Z\d]?\s?\d[ABD-HJLNP-UW-Z]{2})$/i;

export function normalizePostcode(input: string): string {
  return input.trim().toUpperCase().replace(/\s+/g, " ");
}

/** Normalise to the canonical `GU1 3HJ` display format. */
export function formatPostcode(input: string): string {
  const compact = normalizePostcode(input).replace(/\s/g, "");
  if (compact.length < 5) return normalizePostcode(input);
  return `${compact.slice(0, compact.length - 3)} ${compact.slice(-3)}`;
}

export function isValidUkPostcode(input: string): boolean {
  return UK_POSTCODE_PATTERN.test(normalizePostcode(input));
}

export function getPostcodeArea(input: string): string | null {
  const normalized = normalizePostcode(input);
  const match = /^([A-Z]{1,2})\d/.exec(normalized);
  return match?.[1] ?? null;
}

export function resolveServiceZone(postcode: string): ServiceZoneResult {
  const area = getPostcodeArea(postcode);
  if (!area) return "outside";
  if (PRIMARY_POSTCODE_AREAS.includes(area)) return "primary";
  if (EXTENDED_POSTCODE_AREAS.includes(area)) return "extended";
  return "outside";
}

export function getServiceZoneOption(zone: ServiceZone) {
  return SERVICE_ZONE_OPTIONS[zone];
}

export function isServiceZone(value: string): value is ServiceZone {
  return value === "primary" || value === "extended";
}
