"use server";

import { randomInt } from "node:crypto";

import { eq, sql } from "drizzle-orm";

import { db } from "@/db";
import { bookings, type BookingRecord } from "@/db/schema";
import {
  TIME_WINDOW_MAP,
  getUrgencyForService,
} from "@/lib/constants/booking-options";
import { resolveServiceZone } from "@/lib/booking/service-area";
import { sendBookingEmails } from "@/lib/email/send-booking-confirmation";
import {
  bookingSchema,
  toFieldErrors,
  type BookingInput,
} from "@/lib/validations/booking";
import type { CreateBookingResponse } from "@/lib/booking/types";

/* -------------------------------------------------------------------------- */
/*  Helpers                                                                   */
/* -------------------------------------------------------------------------- */

function hasPostgresCode(error: unknown, code: string): boolean {
  if (typeof error !== "object" || error === null) return false;

  if ("code" in error) {
    const candidate = (error as { code?: unknown }).code;
    if (candidate === code) return true;
  }

  if ("cause" in error) {
    return hasPostgresCode((error as { cause?: unknown }).cause, code);
  }

  return false;
}

function generateBookingRef(): string {
  const year = new Date().getFullYear();
  const sequence = randomInt(1000, 10000);
  return `RF-${year}-${sequence}`;
}

interface InsertResult {
  status: "inserted";
  id: string;
}

interface CapacityResult {
  status: "full";
}

/**
 * Atomic capacity-guarded insert.
 *
 * The capacity check and the INSERT are a single Postgres statement, so two
 * concurrent requests cannot both consume the final place in a slot. The
 * unique index on booking_ref protects against reference collisions.
 */
async function insertWithCapacityCheck(
  data: BookingInput,
  bookingRef: string
): Promise<InsertResult | CapacityResult> {
  const capacity = TIME_WINDOW_MAP[data.timeWindow].capacity;

  const result = await db.execute<{ id: string }>(sql`
    INSERT INTO ${bookings} (
      ${sql.identifier("booking_ref")},
      ${sql.identifier("service_type")},
      ${sql.identifier("property_type")},
      ${sql.identifier("urgency_tier")},
      ${sql.identifier("roof_material")},
      ${sql.identifier("building_height")},
      ${sql.identifier("issue_flags")},
      ${sql.identifier("notes")},
      ${sql.identifier("postcode")},
      ${sql.identifier("address_line_1")},
      ${sql.identifier("address_line_2")},
      ${sql.identifier("city")},
      ${sql.identifier("service_zone")},
      ${sql.identifier("scheduled_date")},
      ${sql.identifier("time_window")},
      ${sql.identifier("customer_name")},
      ${sql.identifier("customer_email")},
      ${sql.identifier("customer_phone")},
      ${sql.identifier("preferred_contact")},
      ${sql.identifier("status")},
      ${sql.identifier("email_sent")}
    )
    SELECT
      ${bookingRef},
      ${data.serviceType}::service_type,
      ${data.propertyType}::property_type,
      ${data.urgencyTier}::urgency_tier,
      ${data.roofMaterial}::roof_material,
      ${data.buildingHeight}::building_height,
      ${JSON.stringify(data.issueFlags)}::jsonb,
      ${data.notes.trim() || null},
      ${data.postcode},
      ${data.addressLine1},
      ${data.addressLine2.trim() || null},
      ${data.city},
      ${data.serviceZone}::service_zone,
      ${data.scheduledDate}::date,
      ${data.timeWindow}::time_window,
      ${data.customerName},
      ${data.customerEmail},
      ${data.customerPhone},
      ${data.preferredContact}::preferred_contact,
      'confirmed'::booking_status,
      false
    WHERE (
      SELECT COUNT(*)
      FROM ${bookings}
      WHERE ${bookings.scheduledDate} = ${data.scheduledDate}::date
        AND ${bookings.timeWindow} = ${data.timeWindow}::time_window
        AND ${bookings.status} <> 'cancelled'::booking_status
    ) < ${capacity}
    RETURNING ${sql.identifier("id")}
  `);

  const id = result.rows[0]?.id;
  if (!id) return { status: "full" };
  return { status: "inserted", id };
}

/* -------------------------------------------------------------------------- */
/*  Server Action                                                             */
/* -------------------------------------------------------------------------- */

export async function createBooking(payload: unknown): Promise<CreateBookingResponse> {
  const parsed = bookingSchema.safeParse(payload);

  if (!parsed.success) {
    return {
      success: false,
      message: "Please check the highlighted fields and try again.",
      fieldErrors: toFieldErrors(parsed.error),
    };
  }

  const data = parsed.data;

  /* Defence in depth: never trust derived values from the client. */
  const resolvedZone = resolveServiceZone(data.postcode);
  if (resolvedZone === "outside" || resolvedZone !== data.serviceZone) {
    return {
      success: false,
      message: "We could not verify your address within our service area.",
      fieldErrors: {
        postcode: ["This postcode is outside our online service area. Call us to discuss options."],
      },
    };
  }

  if (getUrgencyForService(data.serviceType) !== data.urgencyTier) {
    return {
      success: false,
      message: "The urgency tier did not match the selected service.",
      fieldErrors: { urgencyTier: ["Choose the correct urgency for this service."] },
    };
  }

  let record: BookingRecord | null = null;
  let lastError: unknown = null;

  /* Retry only on booking-reference collisions; capacity failures exit early. */
  for (let attempt = 0; attempt < 6 && record === null; attempt += 1) {
    const bookingRef = generateBookingRef();

    try {
      const insert = await insertWithCapacityCheck(data, bookingRef);

      if (insert.status === "full") {
        return {
          success: false,
          message:
            "That arrival window has just filled up. Please choose another window or date — your details have been kept.",
          fieldErrors: {
            timeWindow: [
              "This window is now full. Select another time window or date.",
            ],
          },
        };
      }

      const [created] = await db
        .select()
        .from(bookings)
        .where(eq(bookings.id, insert.id))
        .limit(1);

      if (!created) {
        throw new Error(`Booking ${bookingRef} was inserted but could not be read back.`);
      }

      record = created;
    } catch (error) {
      lastError = error;

      if (hasPostgresCode(error, "23505")) {
        console.warn(`[createBooking] Booking reference collision on attempt ${attempt + 1}; retrying.`);
        continue;
      }

      console.error("[createBooking] Database insert failed", error);
      return {
        success: false,
        message:
          "We could not save your booking just now. Please try again, or call 0800 123 4567 and we will book it for you.",
      };
    }
  }

  if (!record) {
    console.error("[createBooking] Exhausted booking reference attempts", lastError);
    return {
      success: false,
      message: "We could not generate a booking reference. Please try again or call 0800 123 4567.",
    };
  }

  /* ---------------------------------------------------------------------- */
  /*  Email dispatch — failures must never roll back a valid booking.        */
  /* ---------------------------------------------------------------------- */

  let emailSent = false;

  try {
    const emailResult = await sendBookingEmails(record);
    emailSent = emailResult.customerSent;
  } catch (error) {
    console.error(`[createBooking] Email dispatch failed for ${record.bookingRef}`, error);
  }

  if (emailSent) {
    try {
      const [updated] = await db
        .update(bookings)
        .set({ emailSent: true, updatedAt: new Date() })
        .where(eq(bookings.id, record.id))
        .returning();

      if (updated) record = updated;
    } catch (error) {
      /* The booking is valid; a failed flag update is logged, not fatal. */
      console.error(`[createBooking] Could not update emailSent for ${record.bookingRef}`, error);
    }
  }

  return {
    success: true,
    bookingRef: record.bookingRef,
    data: record,
  };
}
