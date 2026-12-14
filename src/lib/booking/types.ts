import type { BookingRecord } from "@/db/schema";
import type { TimeWindow } from "@/lib/constants/booking-options";

/**
 * Shared, serialisable action contracts.
 *
 * These types are safe to import from Client Components (type-only imports are
 * erased at build time) and keep the Server Action boundary explicitly typed.
 */

export type ActionResponse<T> =
  | {
      success: true;
      bookingRef: string;
      data: T;
    }
  | {
      success: false;
      message?: string;
      fieldErrors?: Record<string, string[]>;
    };

export type CreateBookingResponse = ActionResponse<BookingRecord>;

export interface SlotAvailability {
  timeWindow: TimeWindow;
  capacity: number;
  booked: number;
  remaining: number;
  available: boolean;
}

export type SlotAvailabilityMap = Record<TimeWindow, SlotAvailability>;

export type SlotAvailabilityResponse =
  | {
      success: true;
      date: string;
      slots: SlotAvailabilityMap;
    }
  | {
      success: false;
      message: string;
    };
