import { z } from "zod";

import {
  BOOKING_STEP_COUNT,
  BUILDING_HEIGHTS,
  EMERGENCY_TIME_WINDOWS,
  ISSUE_FLAG_VALUES,
  PREFERRED_CONTACTS,
  PROPERTY_TYPES,
  ROOF_MATERIALS,
  SERVICE_TYPES,
  SERVICE_ZONES,
  STANDARD_TIME_WINDOWS,
  TIME_WINDOWS,
  URGENCY_TIERS,
  getIssueFlagsForService,
  getUrgencyForService,
  isIssueFlag,
  type BuildingHeight,
  type IssueFlag,
  type PreferredContact,
  type PropertyType,
  type RoofMaterial,
  type ServiceType,
  type ServiceZone,
  type TimeWindow,
  type UrgencyTier,
} from "@/lib/constants/booking-options";
import {
  BOOKING_HORIZON_DAYS,
  differenceInDays,
  formatUkPhoneInput,
  getTodayIso,
  isPastDate,
  isSunday,
  isValidIsoDate,
  normalizeUkPhone,
} from "@/lib/booking/dates";
import {
  formatPostcode,
  isValidUkPostcode,
  resolveServiceZone,
} from "@/lib/booking/service-area";

/* -------------------------------------------------------------------------- */
/*  Primitive schemas                                                         */
/* -------------------------------------------------------------------------- */

export const postcodeSchema = z
  .string()
  .trim()
  .min(1, "Enter your postcode")
  .refine(isValidUkPostcode, "Enter a valid UK postcode, for example GU1 3HJ")
  .transform(formatPostcode);

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, "Enter your email address")
  .pipe(z.email("Enter a valid email address"));

export const phoneSchema = z
  .string()
  .trim()
  .min(1, "Enter your phone number")
  .refine(
    (value) => /^0\d{9,10}$/.test(normalizeUkPhone(value)),
    "Enter a valid UK phone number, for example 07123 456789"
  )
  .transform((value) => formatUkPhoneInput(normalizeUkPhone(value)));

export const customerNameSchema = z
  .string()
  .trim()
  .min(2, "Enter your full name")
  .max(120, "Name must be 120 characters or fewer");

export const isoDateSchema = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a valid date")
  .refine(isValidIsoDate, "Choose a valid date");

const addressLine1Schema = z
  .string()
  .trim()
  .min(3, "Enter the first line of your address")
  .max(160, "Address line 1 must be 160 characters or fewer");

const addressLine2Schema = z
  .string()
  .trim()
  .max(160, "Address line 2 must be 160 characters or fewer")
  .default("");

const citySchema = z
  .string()
  .trim()
  .min(2, "Enter your town or city")
  .max(80, "Town or city must be 80 characters or fewer");

const notesSchema = z
  .string()
  .trim()
  .max(1000, "Notes must be 1,000 characters or fewer")
  .default("");

const issueFlagsSchema = z
  .array(z.enum(ISSUE_FLAG_VALUES, "Choose a valid issue"))
  .max(ISSUE_FLAG_VALUES.length)
  .default([]);

/* -------------------------------------------------------------------------- */
/*  Step 1 — Service & urgency triage                                         */
/* -------------------------------------------------------------------------- */

export const step1Schema = z.object({
  serviceType: z.enum(SERVICE_TYPES, "Choose the service you need"),
  propertyType: z.enum(PROPERTY_TYPES, "Choose a property type"),
});

/* -------------------------------------------------------------------------- */
/*  Step 2 — Roof & property profiling                                        */
/* -------------------------------------------------------------------------- */

export const step2Schema = z.object({
  roofMaterial: z.enum(ROOF_MATERIALS, "Choose your roof material"),
  buildingHeight: z.enum(BUILDING_HEIGHTS, "Choose the building height and access"),
  issueFlags: issueFlagsSchema,
  notes: notesSchema,
});

/* -------------------------------------------------------------------------- */
/*  Step 3 — Location & service area                                          */
/* -------------------------------------------------------------------------- */

export const step3Schema = z
  .object({
    postcode: postcodeSchema,
    addressLine1: addressLine1Schema,
    addressLine2: addressLine2Schema,
    city: citySchema,
    serviceZone: z.enum(SERVICE_ZONES).optional(),
  })
  .superRefine((data, ctx) => {
    const resolvedZone = resolveServiceZone(data.postcode);

    if (resolvedZone === "outside") {
      ctx.addIssue({
        code: "custom",
        path: ["postcode"],
        message:
          "This postcode is outside our online service area. Call 0800 123 4567 and we will see if we can help.",
      });
      return;
    }

    if (!data.serviceZone) {
      ctx.addIssue({
        code: "custom",
        path: ["serviceZone"],
        message: "We could not confirm your service zone. Re-enter your postcode.",
      });
      return;
    }

    if (data.serviceZone !== resolvedZone) {
      ctx.addIssue({
        code: "custom",
        path: ["serviceZone"],
        message: "Your service zone does not match this postcode.",
      });
    }
  });

/* -------------------------------------------------------------------------- */
/*  Step 4 — Scheduling                                                       */
/* -------------------------------------------------------------------------- */

const emergencySchedulingSchema = z
  .object({
    scheduledDate: isoDateSchema,
    timeWindow: z.enum(EMERGENCY_TIME_WINDOWS, "Choose an arrival window"),
    urgencyTier: z.literal("emergency"),
  })
  .superRefine((data, ctx) => {
    if (!isValidIsoDate(data.scheduledDate)) return;

    if (isPastDate(data.scheduledDate)) {
      ctx.addIssue({
        code: "custom",
        path: ["scheduledDate"],
        message: "Choose today or a future date.",
      });
      return;
    }

    if (differenceInDays(getTodayIso(), data.scheduledDate) > BOOKING_HORIZON_DAYS) {
      ctx.addIssue({
        code: "custom",
        path: ["scheduledDate"],
        message: `Emergency slots are available within the next ${BOOKING_HORIZON_DAYS} days.`,
      });
    }

    if (data.timeWindow === "priority_dispatch" && differenceInDays(getTodayIso(), data.scheduledDate) > 1) {
      ctx.addIssue({
        code: "custom",
        path: ["timeWindow"],
        message: "Priority dispatch is only available for today or tomorrow. Choose a standard window for later dates.",
      });
    }
  });

const standardSchedulingSchema = z
  .object({
    scheduledDate: isoDateSchema,
    timeWindow: z.enum(STANDARD_TIME_WINDOWS, "Choose an arrival window"),
    urgencyTier: z.enum(["priority", "standard", "routine"]),
  })
  .superRefine((data, ctx) => {
    if (!isValidIsoDate(data.scheduledDate)) return;

    if (isPastDate(data.scheduledDate)) {
      ctx.addIssue({
        code: "custom",
        path: ["scheduledDate"],
        message: "Choose today or a future date.",
      });
      return;
    }

    if (differenceInDays(getTodayIso(), data.scheduledDate) > BOOKING_HORIZON_DAYS) {
      ctx.addIssue({
        code: "custom",
        path: ["scheduledDate"],
        message: `Choose a date within the next ${BOOKING_HORIZON_DAYS} days.`,
      });
    }

    if (isSunday(data.scheduledDate)) {
      ctx.addIssue({
        code: "custom",
        path: ["scheduledDate"],
        message: "Sunday surveys are reserved for emergencies. Choose Monday to Saturday.",
      });
    }
  });

export function getSchedulingSchema(serviceType: ServiceType) {
  const base =
    serviceType === "emergency_leak" ? emergencySchedulingSchema : standardSchedulingSchema;

  return base.superRefine((data, ctx) => {
    const expectedUrgency = getUrgencyForService(serviceType);
    if (data.urgencyTier !== expectedUrgency) {
      ctx.addIssue({
        code: "custom",
        path: ["urgencyTier"],
        message: "Urgency tier does not match the selected service.",
      });
    }
  });
}

/* -------------------------------------------------------------------------- */
/*  Step 5 — Contact & confirmation                                           */
/* -------------------------------------------------------------------------- */

export const step5Schema = z.object({
  customerName: customerNameSchema,
  customerEmail: emailSchema,
  customerPhone: phoneSchema,
  preferredContact: z.enum(PREFERRED_CONTACTS, "Choose how we should contact you"),
  consent: z
    .boolean()
    .refine((value) => value, "Please confirm you agree to be contacted about this booking"),
});

/* -------------------------------------------------------------------------- */
/*  Master booking schema — discriminated by service type                     */
/* -------------------------------------------------------------------------- */

const baseBookingFields = z.object({
  propertyType: z.enum(PROPERTY_TYPES, "Choose a property type"),
  roofMaterial: z.enum(ROOF_MATERIALS, "Choose a roof material"),
  buildingHeight: z.enum(BUILDING_HEIGHTS, "Choose the building height and access"),
  issueFlags: issueFlagsSchema,
  notes: notesSchema,
  postcode: postcodeSchema,
  addressLine1: addressLine1Schema,
  addressLine2: addressLine2Schema,
  city: citySchema,
  serviceZone: z.enum(SERVICE_ZONES, "Confirm your service zone"),
  scheduledDate: isoDateSchema,
  customerName: customerNameSchema,
  customerEmail: emailSchema,
  customerPhone: phoneSchema,
  preferredContact: z.enum(PREFERRED_CONTACTS, "Choose how we should contact you"),
  consent: z
    .boolean()
    .refine((value) => value, "Please confirm you agree to be contacted about this booking"),
});

type BranchData = {
  issueFlags: IssueFlag[];
  serviceZone: ServiceZone;
  postcode: string;
  scheduledDate: string;
  timeWindow: TimeWindow;
};

function refineBranch(serviceType: ServiceType) {
  return (data: BranchData, ctx: z.RefinementCtx): void => {
    /* Service area must match the postcode and can never be out of area. */
    const resolvedZone = resolveServiceZone(data.postcode);
    if (resolvedZone === "outside") {
      ctx.addIssue({
        code: "custom",
        path: ["postcode"],
        message: "This postcode is outside our service area.",
      });
    } else if (resolvedZone !== data.serviceZone) {
      ctx.addIssue({
        code: "custom",
        path: ["serviceZone"],
        message: "Your service zone does not match this postcode.",
      });
    }

    /* Issue flags must be relevant to the selected service. */
    const allowedFlags = new Set<string>(getIssueFlagsForService(serviceType).map((option) => option.value));
    const invalidFlags = data.issueFlags.filter((flag) => !allowedFlags.has(flag));
    if (invalidFlags.length > 0) {
      ctx.addIssue({
        code: "custom",
        path: ["issueFlags"],
        message: "Some selected issues do not match this service. Review your selections.",
      });
    }

    /* Scheduling rules. */
    if (!isValidIsoDate(data.scheduledDate)) return;

    if (isPastDate(data.scheduledDate)) {
      ctx.addIssue({
        code: "custom",
        path: ["scheduledDate"],
        message: "Choose today or a future date.",
      });
      return;
    }

    if (differenceInDays(getTodayIso(), data.scheduledDate) > BOOKING_HORIZON_DAYS) {
      ctx.addIssue({
        code: "custom",
        path: ["scheduledDate"],
        message: `Choose a date within the next ${BOOKING_HORIZON_DAYS} days.`,
      });
    }

    if (serviceType === "emergency_leak") {
      if (data.timeWindow === "priority_dispatch" && differenceInDays(getTodayIso(), data.scheduledDate) > 1) {
        ctx.addIssue({
          code: "custom",
          path: ["timeWindow"],
          message: "Priority dispatch is only available for today or tomorrow.",
        });
      }
    } else {
      if (isSunday(data.scheduledDate)) {
        ctx.addIssue({
          code: "custom",
          path: ["scheduledDate"],
          message: "Sunday surveys are reserved for emergencies.",
        });
      }
      if (data.timeWindow === "priority_dispatch") {
        ctx.addIssue({
          code: "custom",
          path: ["timeWindow"],
          message: "Priority dispatch is only available for emergency bookings.",
        });
      }
    }
  };
}

function createBookingBranch<
  TService extends ServiceType,
  TUrgency extends UrgencyTier,
>(
  serviceType: TService,
  urgencyTier: TUrgency,
  timeWindows: readonly [TimeWindow, ...TimeWindow[]]
) {
  return baseBookingFields
    .extend({
      serviceType: z.literal(serviceType),
      urgencyTier: z.literal(urgencyTier),
      timeWindow: z.enum(timeWindows, "Choose an arrival window"),
    })
    .superRefine(refineBranch(serviceType));
}

export const bookingSchema = z.discriminatedUnion("serviceType", [
  createBookingBranch("emergency_leak", "emergency", EMERGENCY_TIME_WINDOWS),
  createBookingBranch("full_replacement", "standard", STANDARD_TIME_WINDOWS),
  createBookingBranch("targeted_repair", "priority", STANDARD_TIME_WINDOWS),
  createBookingBranch("routine_inspection", "routine", STANDARD_TIME_WINDOWS),
]);

export type BookingInput = z.infer<typeof bookingSchema>;
export type BookingStep = 1 | 2 | 3 | 4 | 5;

/* -------------------------------------------------------------------------- */
/*  Draft state + persistence                                                 */
/* -------------------------------------------------------------------------- */

export interface BookingDraft {
  serviceType?: ServiceType;
  propertyType?: PropertyType;
  roofMaterial?: RoofMaterial;
  buildingHeight?: BuildingHeight;
  issueFlags: IssueFlag[];
  notes: string;
  postcode: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  serviceZone?: ServiceZone;
  scheduledDate?: string;
  timeWindow?: TimeWindow;
  urgencyTier?: UrgencyTier;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  preferredContact?: PreferredContact;
  consent: boolean;
}

export const EMPTY_BOOKING_DRAFT: BookingDraft = {
  issueFlags: [],
  notes: "",
  postcode: "",
  addressLine1: "",
  addressLine2: "",
  city: "",
  customerName: "",
  customerEmail: "",
  customerPhone: "",
  consent: false,
};

/** Loose schema used only to hydrate a draft from sessionStorage safely. */
export const storedBookingDraftSchema = z.object({
  serviceType: z.enum(SERVICE_TYPES).optional(),
  propertyType: z.enum(PROPERTY_TYPES).optional(),
  roofMaterial: z.enum(ROOF_MATERIALS).optional(),
  buildingHeight: z.enum(BUILDING_HEIGHTS).optional(),
  issueFlags: z.array(z.enum(ISSUE_FLAG_VALUES)).optional(),
  notes: z.string().optional(),
  postcode: z.string().optional(),
  addressLine1: z.string().optional(),
  addressLine2: z.string().optional(),
  city: z.string().optional(),
  serviceZone: z.enum(SERVICE_ZONES).optional(),
  scheduledDate: z.string().optional(),
  timeWindow: z.enum(TIME_WINDOWS).optional(),
  urgencyTier: z.enum(URGENCY_TIERS).optional(),
  customerName: z.string().optional(),
  customerEmail: z.string().optional(),
  customerPhone: z.string().optional(),
  preferredContact: z.enum(PREFERRED_CONTACTS).optional(),
  consent: z.boolean().optional(),
});

export function hydrateBookingDraft(raw: unknown): BookingDraft {
  const parsed = storedBookingDraftSchema.safeParse(raw);
  if (!parsed.success) return { ...EMPTY_BOOKING_DRAFT };

  const draft: BookingDraft = {
    ...EMPTY_BOOKING_DRAFT,
    ...parsed.data,
    issueFlags: (parsed.data.issueFlags ?? []).filter(isIssueFlag),
  };

  /* Never restore a flag that is invalid for the restored service. */
  if (draft.serviceType) {
    const allowed = new Set<string>(
      getIssueFlagsForService(draft.serviceType).map((option) => option.value)
    );
    draft.issueFlags = draft.issueFlags.filter((flag) => allowed.has(flag));
    draft.urgencyTier = getUrgencyForService(draft.serviceType);
  }

  return draft;
}

/* -------------------------------------------------------------------------- */
/*  Validation helpers                                                        */
/* -------------------------------------------------------------------------- */

export type FieldErrors = Record<string, string[]>;

export type StepValidationResult =
  | { success: true }
  | { success: false; fieldErrors: FieldErrors };

export function toFieldErrors(error: z.ZodError): FieldErrors {
  const fieldErrors: FieldErrors = {};

  for (const issue of error.issues) {
    const key = issue.path.length > 0 ? issue.path.map(String).join(".") : "form";
    fieldErrors[key] = [...(fieldErrors[key] ?? []), issue.message];
  }

  return fieldErrors;
}

export function validateBookingStep(step: BookingStep, draft: BookingDraft): StepValidationResult {
  let result: z.ZodSafeParseResult<unknown>;

  switch (step) {
    case 1:
      result = step1Schema.safeParse(draft);
      break;
    case 2:
      result = step2Schema.safeParse(draft);
      break;
    case 3:
      result = step3Schema.safeParse(draft);
      break;
    case 4:
      if (!draft.serviceType) {
        return {
          success: false,
          fieldErrors: { serviceType: ["Choose a service before scheduling."] },
        };
      }
      result = getSchedulingSchema(draft.serviceType).safeParse(draft);
      break;
    case 5:
      result = step5Schema.safeParse(draft);
      break;
    default: {
      const exhaustive: never = step;
      throw new Error(`Unknown booking step: ${String(exhaustive)}`);
    }
  }

  if (result.success) return { success: true };
  return { success: false, fieldErrors: toFieldErrors(result.error) };
}

/** The first step that still has invalid/missing data (1–5). */
export function getFirstIncompleteStep(draft: BookingDraft): BookingStep {
  for (let step = 1; step <= BOOKING_STEP_COUNT; step += 1) {
    const current = step as BookingStep;
    if (!validateBookingStep(current, draft).success) return current;
  }
  return 5;
}

/** Map a server field error back to the step that owns it. */
export const FIELD_STEP_MAP: Readonly<Record<string, BookingStep>> = {
  serviceType: 1,
  propertyType: 1,
  roofMaterial: 2,
  buildingHeight: 2,
  issueFlags: 2,
  notes: 2,
  postcode: 3,
  addressLine1: 3,
  addressLine2: 3,
  city: 3,
  serviceZone: 3,
  scheduledDate: 4,
  timeWindow: 4,
  urgencyTier: 4,
  customerName: 5,
  customerEmail: 5,
  customerPhone: 5,
  preferredContact: 5,
  consent: 5,
};

export function getStepForField(field: string): BookingStep | null {
  return FIELD_STEP_MAP[field] ?? null;
}
