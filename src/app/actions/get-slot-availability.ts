"use server";

import { and, count, eq, ne } from "drizzle-orm";

import { db } from "@/db";
import { bookings } from "@/db/schema";
import {
  TIME_WINDOW_OPTIONS,
  type TimeWindow,
} from "@/lib/constants/booking-options";
import { isPastDate, isValidIsoDate } from "@/lib/booking/dates";
import { isoDateSchema } from "@/lib/validations/booking";
import type {
  SlotAvailability,
  SlotAvailabilityMap,
  SlotAvailabilityResponse,
} from "@/lib/booking/types";

/**
 * Live slot capacity for a single date.
 *
 * Called by the scheduling step whenever the selected date changes. The
 * authoritative capacity check still happens inside createBooking's atomic
 * conditional INSERT, so a stale client view can never oversell a slot.
 */
export async function getSlotAvailability(date: string): Promise<SlotAvailabilityResponse> {
  const parsedDate = isoDateSchema.safeParse(date);

  if (!parsedDate.success) {
    return { success: false, message: "Choose a valid date." };
  }

  if (isPastDate(parsedDate.data) || !isValidIsoDate(parsedDate.data)) {
    return { success: false, message: "Availability cannot be checked for a past date." };
  }

  try {
    const rows = await db
      .select({
        timeWindow: bookings.timeWindow,
        booked: count(),
      })
      .from(bookings)
      .where(
        and(
          eq(bookings.scheduledDate, parsedDate.data),
          ne(bookings.status, "cancelled")
        )
      )
      .groupBy(bookings.timeWindow);

    const bookedByWindow = new Map<TimeWindow, number>();
    for (const row of rows) {
      bookedByWindow.set(row.timeWindow, Number(row.booked));
    }

    const slots = Object.fromEntries(
      TIME_WINDOW_OPTIONS.map((option) => {
        const booked = bookedByWindow.get(option.value) ?? 0;
        const remaining = Math.max(option.capacity - booked, 0);
        const slot: SlotAvailability = {
          timeWindow: option.value,
          capacity: option.capacity,
          booked,
          remaining,
          available: remaining > 0,
        };
        return [option.value, slot];
      })
    ) as SlotAvailabilityMap;

    return { success: true, date: parsedDate.data, slots };
  } catch (error) {
    console.error("[getSlotAvailability] Failed to load slot capacity", error);
    return {
      success: false,
      message: "Live availability is temporarily unavailable. You can still request this slot and we will confirm it.",
    };
  }
}
