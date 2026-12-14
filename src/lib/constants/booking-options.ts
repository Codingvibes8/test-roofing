/**
 * Single source of truth for every booking option.
 *
 * This module is intentionally dependency-free (no React, no Drizzle) so it can
 * be imported by client components, server actions, validation schemas, email
 * templates and the database schema without pulling anything server-only into
 * the browser bundle.
 */

/* -------------------------------------------------------------------------- */
/*  Enum value tuples (shared with Drizzle pgEnum + Zod)                       */
/* -------------------------------------------------------------------------- */

export const SERVICE_TYPES = [
  "emergency_leak",
  "full_replacement",
  "targeted_repair",
  "routine_inspection",
] as const;
export type ServiceType = (typeof SERVICE_TYPES)[number];

export const PROPERTY_TYPES = ["residential", "commercial"] as const;
export type PropertyType = (typeof PROPERTY_TYPES)[number];

export const URGENCY_TIERS = ["emergency", "priority", "standard", "routine"] as const;
export type UrgencyTier = (typeof URGENCY_TIERS)[number];

export const ROOF_MATERIALS = [
  "asphalt_shingles",
  "clay_concrete_tiles",
  "natural_slate",
  "flat_epdm_grp",
  "metal",
  "unknown",
] as const;
export type RoofMaterial = (typeof ROOF_MATERIALS)[number];

export const BUILDING_HEIGHTS = [
  "one_storey",
  "two_storey",
  "three_plus",
  "difficult_access",
] as const;
export type BuildingHeight = (typeof BUILDING_HEIGHTS)[number];

export const TIME_WINDOWS = [
  "morning",
  "midday",
  "afternoon",
  "priority_dispatch",
] as const;
export type TimeWindow = (typeof TIME_WINDOWS)[number];

export const SERVICE_ZONES = ["primary", "extended"] as const;
export type ServiceZone = (typeof SERVICE_ZONES)[number];
/** UI-only value; never persisted. */
export type ServiceZoneResult = ServiceZone | "outside";

export const PREFERRED_CONTACTS = ["phone", "sms", "email"] as const;
export type PreferredContact = (typeof PREFERRED_CONTACTS)[number];

export const BOOKING_STATUSES = [
  "pending",
  "confirmed",
  "dispatched",
  "completed",
  "cancelled",
] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];

export const ISSUE_FLAG_VALUES = [
  "active_water_ingress",
  "storm_damage",
  "missing_or_slipped_tiles",
  "flashing_failure",
  "chimney_defect",
  "guttering_damage",
  "sagging_deck",
  "ceiling_staining",
  "moss_or_algae",
  "flat_roof_blistering",
  "skylight_leak",
  "insurance_claim",
  "drone_survey_needed",
] as const;
export type IssueFlag = (typeof ISSUE_FLAG_VALUES)[number];

/* -------------------------------------------------------------------------- */
/*  Icon name union (resolved to Lucide components inside the UI)             */
/* -------------------------------------------------------------------------- */

export type BookingIconName =
  | "Siren"
  | "CloudLightning"
  | "House"
  | "Wrench"
  | "ScanLine"
  | "Building2"
  | "Layers"
  | "Ruler"
  | "HardHat"
  | "Phone"
  | "MessageSquare"
  | "Mail"
  | "ShieldCheck"
  | "Award"
  | "Star"
  | "Timer"
  | "BadgeCheck"
  | "FileText"
  | "CalendarDays"
  | "MapPin";

/* -------------------------------------------------------------------------- */
/*  Services                                                                  */
/* -------------------------------------------------------------------------- */

export interface ServiceOption {
  readonly value: ServiceType;
  readonly title: string;
  readonly shortTitle: string;
  readonly description: string;
  readonly icon: BookingIconName;
  readonly urgencyTier: UrgencyTier;
  readonly badge: string;
  readonly accent: "danger" | "brand" | "ink" | "teal";
}

export const SERVICE_OPTIONS: readonly ServiceOption[] = [
  {
    value: "emergency_leak",
    title: "Emergency Leak / Storm Damage",
    shortTitle: "Emergency leak",
    description:
      "Active water ingress, storm damage or a roof that needs making safe. Priority dispatch, 24/7.",
    icon: "Siren",
    urgencyTier: "emergency",
    badge: "Priority dispatch",
    accent: "danger",
  },
  {
    value: "full_replacement",
    title: "Full Roof Replacement",
    shortTitle: "Full replacement",
    description:
      "A complete re-roof or flat-roof renewal, surveyed and quoted with a fixed written price.",
    icon: "House",
    urgencyTier: "standard",
    badge: "Fixed written quote",
    accent: "brand",
  },
  {
    value: "targeted_repair",
    title: "Targeted Roof Repair",
    shortTitle: "Targeted repair",
    description:
      "Flashing, slipped tiles, chimney, guttering or a localised leak repaired by specialists.",
    icon: "Wrench",
    urgencyTier: "priority",
    badge: "Most booked",
    accent: "ink",
  },
  {
    value: "routine_inspection",
    title: "Routine Inspection / Drone Survey",
    shortTitle: "Inspection",
    description:
      "A no-obligation condition survey, including a drone inspection where access is difficult.",
    icon: "ScanLine",
    urgencyTier: "routine",
    badge: "Free drone survey",
    accent: "teal",
  },
] as const;

export const SERVICE_OPTION_MAP: Readonly<Record<ServiceType, ServiceOption>> =
  Object.fromEntries(SERVICE_OPTIONS.map((option) => [option.value, option])) as Record<
    ServiceType,
    ServiceOption
  >;

export function getServiceOption(serviceType: ServiceType): ServiceOption {
  return SERVICE_OPTION_MAP[serviceType];
}

export function getUrgencyForService(serviceType: ServiceType): UrgencyTier {
  return SERVICE_OPTION_MAP[serviceType].urgencyTier;
}

/* -------------------------------------------------------------------------- */
/*  Property type                                                             */
/* -------------------------------------------------------------------------- */

export interface PropertyTypeOption {
  readonly value: PropertyType;
  readonly title: string;
  readonly description: string;
  readonly icon: BookingIconName;
}

export const PROPERTY_TYPE_OPTIONS: readonly PropertyTypeOption[] = [
  {
    value: "residential",
    title: "Residential",
    description: "Homes, flats, extensions and residential landlords.",
    icon: "House",
  },
  {
    value: "commercial",
    title: "Commercial / Industrial",
    description: "Offices, retail, warehouses, schools and property portfolios.",
    icon: "Building2",
  },
] as const;

/* -------------------------------------------------------------------------- */
/*  Urgency tiers                                                             */
/* -------------------------------------------------------------------------- */

export interface UrgencyOption {
  readonly value: UrgencyTier;
  readonly label: string;
  readonly description: string;
  readonly sla: string;
  readonly tone: "danger" | "warning" | "info" | "neutral";
}

export const URGENCY_OPTIONS: readonly UrgencyOption[] = [
  {
    value: "emergency",
    label: "Emergency",
    description: "Priority dispatch — same-day or within 24 hours.",
    sla: "Target response within 60 minutes",
    tone: "danger",
  },
  {
    value: "priority",
    label: "Priority",
    description: "Next available appointment, usually within 48 hours.",
    sla: "Target response within 4 working hours",
    tone: "warning",
  },
  {
    value: "standard",
    label: "Standard",
    description: "Planned survey within 3–5 working days.",
    sla: "Target response within 1 working day",
    tone: "info",
  },
  {
    value: "routine",
    label: "Routine",
    description: "Flexible scheduling for inspections and planned work.",
    sla: "Target response within 2 working days",
    tone: "neutral",
  },
] as const;

export const URGENCY_OPTION_MAP: Readonly<Record<UrgencyTier, UrgencyOption>> =
  Object.fromEntries(URGENCY_OPTIONS.map((option) => [option.value, option])) as Record<
    UrgencyTier,
    UrgencyOption
  >;

/* -------------------------------------------------------------------------- */
/*  Roof materials                                                            */
/* -------------------------------------------------------------------------- */

export interface SelectOption<T extends string> {
  readonly value: T;
  readonly label: string;
  readonly description?: string;
}

export const ROOF_MATERIAL_OPTIONS: readonly SelectOption<RoofMaterial>[] = [
  {
    value: "asphalt_shingles",
    label: "Asphalt Shingles",
    description: "Grey/black shingle roofs, common on modern homes.",
  },
  {
    value: "clay_concrete_tiles",
    label: "Clay / Concrete Tiles",
    description: "Interlocking pantiles, plain tiles or clay rosemary.",
  },
  {
    value: "natural_slate",
    label: "Natural Slate",
    description: "Welsh slate or reclaimed slate on period properties.",
  },
  {
    value: "flat_epdm_grp",
    label: "Flat EPDM / GRP Fibreglass",
    description: "Rubber, fibreglass or felt flat roofs and garages.",
  },
  {
    value: "metal",
    label: "Metal",
    description: "Standing seam, corrugated or metal profile sheeting.",
  },
  {
    value: "unknown",
    label: "Not sure / Unknown",
    description: "No problem — our surveyor will identify it on site.",
  },
] as const;

export const ROOF_MATERIAL_MAP: Readonly<Record<RoofMaterial, SelectOption<RoofMaterial>>> =
  Object.fromEntries(ROOF_MATERIAL_OPTIONS.map((option) => [option.value, option])) as Record<
    RoofMaterial,
    SelectOption<RoofMaterial>
  >;

/* -------------------------------------------------------------------------- */
/*  Building height / access                                                  */
/* -------------------------------------------------------------------------- */

export const BUILDING_HEIGHT_OPTIONS: readonly SelectOption<BuildingHeight>[] = [
  { value: "one_storey", label: "1 Storey", description: "Bungalow, garage or single-level extension." },
  { value: "two_storey", label: "2 Storeys", description: "Standard house or low commercial unit." },
  { value: "three_plus", label: "3+ Storeys", description: "Taller property or commercial building." },
  {
    value: "difficult_access",
    label: "Difficult Access / Scaffolding Likely",
    description: "Steep pitch, tight boundary, height or obstruction.",
  },
] as const;

export const BUILDING_HEIGHT_MAP: Readonly<
  Record<BuildingHeight, SelectOption<BuildingHeight>>
> = Object.fromEntries(
  BUILDING_HEIGHT_OPTIONS.map((option) => [option.value, option])
) as Record<BuildingHeight, SelectOption<BuildingHeight>>;

/* -------------------------------------------------------------------------- */
/*  Time windows + capacity                                                   */
/* -------------------------------------------------------------------------- */

export interface TimeWindowOption {
  readonly value: TimeWindow;
  readonly label: string;
  readonly shortLabel: string;
  readonly start: string;
  readonly end: string;
  readonly capacity: number;
  readonly emergencyOnly: boolean;
  readonly description: string;
}

export const TIME_WINDOW_OPTIONS: readonly TimeWindowOption[] = [
  {
    value: "priority_dispatch",
    label: "Urgent Priority Dispatch",
    shortLabel: "Priority",
    start: "ASAP",
    end: "within 24h",
    capacity: 2,
    emergencyOnly: true,
    description: "Emergency crew dispatched today or first thing tomorrow.",
  },
  {
    value: "morning",
    label: "Morning",
    shortLabel: "Morning",
    start: "08:00",
    end: "11:00",
    capacity: 3,
    emergencyOnly: false,
    description: "Surveyor arrives between 08:00 and 11:00.",
  },
  {
    value: "midday",
    label: "Midday",
    shortLabel: "Midday",
    start: "11:00",
    end: "14:00",
    capacity: 3,
    emergencyOnly: false,
    description: "Surveyor arrives between 11:00 and 14:00.",
  },
  {
    value: "afternoon",
    label: "Afternoon",
    shortLabel: "Afternoon",
    start: "14:00",
    end: "17:00",
    capacity: 3,
    emergencyOnly: false,
    description: "Surveyor arrives between 14:00 and 17:00.",
  },
] as const;

export const TIME_WINDOW_MAP: Readonly<Record<TimeWindow, TimeWindowOption>> =
  Object.fromEntries(TIME_WINDOW_OPTIONS.map((option) => [option.value, option])) as Record<
    TimeWindow,
    TimeWindowOption
  >;

export const STANDARD_TIME_WINDOWS = ["morning", "midday", "afternoon"] as const;
export const EMERGENCY_TIME_WINDOWS = [
  "priority_dispatch",
  "morning",
  "midday",
  "afternoon",
] as const;

/* -------------------------------------------------------------------------- */
/*  Conditional issue flags                                                   */
/* -------------------------------------------------------------------------- */

export interface IssueFlagOption {
  readonly value: IssueFlag;
  readonly label: string;
  readonly description: string;
  readonly availableFor: readonly ServiceType[];
  readonly urgent?: boolean;
}

export const ISSUE_FLAG_OPTIONS: readonly IssueFlagOption[] = [
  {
    value: "active_water_ingress",
    label: "Active water ingress",
    description: "Water is coming through now or has done recently.",
    availableFor: ["emergency_leak", "targeted_repair", "full_replacement", "routine_inspection"],
    urgent: true,
  },
  {
    value: "storm_damage",
    label: "Storm damage",
    description: "Wind, hail or falling debris has damaged the roof.",
    availableFor: ["emergency_leak", "full_replacement", "targeted_repair"],
    urgent: true,
  },
  {
    value: "missing_or_slipped_tiles",
    label: "Missing or slipped tiles/shingles",
    description: "Visible gaps, displaced tiles or shingles.",
    availableFor: ["emergency_leak", "full_replacement", "targeted_repair"],
  },
  {
    value: "flashing_failure",
    label: "Flashing failure",
    description: "Leaks at chimney, wall, valley or roof-window junctions.",
    availableFor: ["emergency_leak", "targeted_repair"],
  },
  {
    value: "chimney_defect",
    label: "Chimney defect",
    description: "Cracked render, failed flaunching or leaking chimney.",
    availableFor: ["targeted_repair", "full_replacement"],
  },
  {
    value: "guttering_damage",
    label: "Guttering / fascia damage",
    description: "Overflowing, detached or broken rainwater goods.",
    availableFor: ["targeted_repair"],
  },
  {
    value: "sagging_deck",
    label: "Sagging roof deck",
    description: "A visible dip or spongy area — needs urgent assessment.",
    availableFor: ["emergency_leak", "targeted_repair", "full_replacement"],
    urgent: true,
  },
  {
    value: "ceiling_staining",
    label: "Ceiling staining / damp patches",
    description: "Brown marks or damp inside the property.",
    availableFor: ["emergency_leak", "targeted_repair", "routine_inspection"],
    urgent: true,
  },
  {
    value: "moss_or_algae",
    label: "Moss, algae or blocked valleys",
    description: "Heavy growth or debris trapping water on the roof.",
    availableFor: ["routine_inspection", "targeted_repair", "full_replacement"],
  },
  {
    value: "flat_roof_blistering",
    label: "Flat roof blistering / ponding",
    description: "Bubbles, splits or standing water on a flat roof.",
    availableFor: ["targeted_repair", "full_replacement", "emergency_leak"],
  },
  {
    value: "skylight_leak",
    label: "Skylight / roof window leak",
    description: "Water around a Velux or roof-light frame.",
    availableFor: ["emergency_leak", "targeted_repair"],
  },
  {
    value: "insurance_claim",
    label: "Insurance claim in progress",
    description: "We can provide a detailed report for your insurer.",
    availableFor: ["emergency_leak", "full_replacement", "targeted_repair"],
  },
  {
    value: "drone_survey_needed",
    label: "Drone survey needed",
    description: "Difficult or unsafe access — we can inspect by drone.",
    availableFor: ["routine_inspection", "full_replacement"],
  },
] as const;

export function getIssueFlagsForService(serviceType: ServiceType): readonly IssueFlagOption[] {
  return ISSUE_FLAG_OPTIONS.filter((option) => option.availableFor.includes(serviceType));
}

export function isIssueFlag(value: string): value is IssueFlag {
  return (ISSUE_FLAG_VALUES as readonly string[]).includes(value);
}

/* -------------------------------------------------------------------------- */
/*  Preferred contact                                                         */
/* -------------------------------------------------------------------------- */

export interface ContactMethodOption {
  readonly value: PreferredContact;
  readonly label: string;
  readonly description: string;
  readonly icon: BookingIconName;
}

export const CONTACT_METHOD_OPTIONS: readonly ContactMethodOption[] = [
  { value: "phone", label: "Phone call", description: "Fastest for urgent issues.", icon: "Phone" },
  { value: "sms", label: "SMS / text", description: "Updates and reminders by text.", icon: "MessageSquare" },
  { value: "email", label: "Email", description: "Written confirmation and quote.", icon: "Mail" },
] as const;

/* -------------------------------------------------------------------------- */
/*  Service area                                                              */
/* -------------------------------------------------------------------------- */

export interface ServiceZoneOption {
  readonly value: ServiceZone;
  readonly label: string;
  readonly headline: string;
  readonly description: string;
  readonly calloutFee: string | null;
  readonly tone: "success" | "warning";
}

export const SERVICE_ZONE_OPTIONS: Readonly<Record<ServiceZone, ServiceZoneOption>> = {
  primary: {
    value: "primary",
    label: "Primary Service Zone",
    headline: "In Primary Service Zone — Free Call-Out",
    description: "Your address is inside our core coverage area. Surveys and call-outs are free.",
    calloutFee: null,
    tone: "success",
  },
  extended: {
    value: "extended",
    label: "Extended Service Zone",
    headline: "Extended Zone — call-out fee may apply",
    description:
      "We cover your area with a small £35 call-out fee, waived in full if you proceed with the work.",
    calloutFee: "£35 call-out, waived if you proceed",
    tone: "warning",
  },
} as const;

/**
 * UK postcode areas covered. The outward code (e.g. GU1) is matched by area
 * first; anything outside both lists is treated as out of area.
 */
export const PRIMARY_POSTCODE_AREAS: readonly string[] = [
  "GU",
  "RH",
  "KT",
  "CR",
  "SM",
  "TW",
] as const;

export const EXTENDED_POSTCODE_AREAS: readonly string[] = [
  "SL",
  "RG",
  "BN",
  "SW",
  "SE",
  "BR",
  "UB",
  "HA",
  "WD",
] as const;

/* -------------------------------------------------------------------------- */
/*  Trust rail                                                                */
/* -------------------------------------------------------------------------- */

export interface TrustBadge {
  readonly label: string;
  readonly value: string;
  readonly icon: BookingIconName;
}

export const TRUST_BADGES: readonly TrustBadge[] = [
  { label: "Verified rating", value: "4.9 / 5 from 184 reviews", icon: "Star" },
  { label: "Public liability", value: "£5m cover", icon: "ShieldCheck" },
  { label: "Emergency SLA", value: "60-minute target response", icon: "Timer" },
  { label: "Accreditations", value: "Checkatrade & Google verified", icon: "BadgeCheck" },
  { label: "Workmanship", value: "Up to 25-year guarantee", icon: "Award" },
  { label: "Quotes", value: "No-obligation written quote", icon: "FileText" },
] as const;

export const WHAT_HAPPENS_NEXT = [
  {
    title: "We confirm your slot",
    description: "A coordinator calls or texts within the response window for your urgency tier.",
  },
  {
    title: "Surveyor attends",
    description: "A fully insured, vetted surveyor inspects the roof and documents the issue.",
  },
  {
    title: "Written quote",
    description: "You receive a clear, fixed written quote with no obligation to proceed.",
  },
  {
    title: "Work booked on your terms",
    description: "Only after you approve the quote do we schedule any repair or replacement.",
  },
] as const;

/* -------------------------------------------------------------------------- */
/*  Wizard steps                                                              */
/* -------------------------------------------------------------------------- */

export interface BookingStepDefinition {
  readonly id: 1 | 2 | 3 | 4 | 5;
  readonly title: string;
  readonly shortTitle: string;
  readonly description: string;
}

export const BOOKING_STEPS: readonly BookingStepDefinition[] = [
  {
    id: 1,
    title: "Service & urgency",
    shortTitle: "Service",
    description: "Tell us what you need and how urgent it is.",
  },
  {
    id: 2,
    title: "Roof & property",
    shortTitle: "Roof",
    description: "Help us send the right surveyor with the right kit.",
  },
  {
    id: 3,
    title: "Location",
    shortTitle: "Location",
    description: "Confirm you are inside our service area.",
  },
  {
    id: 4,
    title: "Schedule",
    shortTitle: "Schedule",
    description: "Choose a date and arrival window that suits you.",
  },
  {
    id: 5,
    title: "Contact & confirm",
    shortTitle: "Confirm",
    description: "Add your details and lock in the appointment.",
  },
] as const;

export const BOOKING_STEP_COUNT = BOOKING_STEPS.length;

export function isBookingStep(value: number): value is 1 | 2 | 3 | 4 | 5 {
  return Number.isInteger(value) && value >= 1 && value <= 5;
}
