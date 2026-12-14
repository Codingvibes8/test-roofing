import {
  SERVICE_OPTION_MAP,
  TIME_WINDOW_MAP,
  type ServiceType,
  type TimeWindow,
} from "@/lib/constants/booking-options";
import { formatLongDate } from "@/lib/booking/dates";
import { siteConfig } from "@/data/siteData";

/**
 * RFC 5545 calendar generation for the confirmation screen.
 * Times are written as floating local times, so the appointment appears at
 * 08:00–11:00 in the customer's own calendar regardless of their timezone.
 */

export interface IcsBooking {
  bookingRef: string;
  serviceType: ServiceType;
  scheduledDate: string;
  timeWindow: TimeWindow;
  customerName: string;
  addressLine1: string;
  addressLine2: string | null;
  city: string;
  postcode: string;
  notes?: string | null;
  customerPhone?: string;
}

function escapeIcsText(value: string): string {
  return value
    .replaceAll("\\", "\\\\")
    .replaceAll("\r\n", "\\n")
    .replaceAll("\n", "\\n")
    .replaceAll(",", "\\,")
    .replaceAll(";", "\\;");
}

function foldLine(line: string): string {
  const limit = 73;
  if (line.length <= limit) return line;

  const chunks: string[] = [line.slice(0, limit)];
  let remaining = line.slice(limit);

  while (remaining.length > 0) {
    chunks.push(` ${remaining.slice(0, limit - 1)}`);
    remaining = remaining.slice(limit - 1);
  }

  return chunks.join("\r\n");
}

function utcStamp(date: Date): string {
  return date
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}Z$/, "Z");
}

function localDateTime(isoDate: string, time: string): string {
  return `${isoDate.replaceAll("-", "")}T${time.replace(":", "")}00`;
}

function bookingWindow(booking: IcsBooking): { start: string; end: string } {
  const option = TIME_WINDOW_MAP[booking.timeWindow];

  if (booking.timeWindow === "priority_dispatch") {
    return { start: "08:00", end: "17:00" };
  }

  return { start: option.start, end: option.end };
}

export function buildBookingIcs(booking: IcsBooking): string {
  const service = SERVICE_OPTION_MAP[booking.serviceType];
  const window = TIME_WINDOW_MAP[booking.timeWindow];
  const { start, end } = bookingWindow(booking);
  const address = [booking.addressLine1, booking.addressLine2, booking.city, booking.postcode]
    .filter((part): part is string => Boolean(part && part.trim()))
    .join(", ");

  const description = [
    `${service.title} — booking ${booking.bookingRef}`,
    "",
    `Appointment: ${formatLongDate(booking.scheduledDate)}`,
    window.value === "priority_dispatch"
      ? "Arrival: Urgent Priority Dispatch (within 24 hours — exact time confirmed by phone)"
      : `Arrival: ${window.label}, ${window.start}–${window.end}`,
    `Property: ${address}`,
    "",
    booking.notes ? `Notes: ${booking.notes}` : "",
    "",
    `Need to change it? Call ${siteConfig.phoneDisplay} or email ${siteConfig.email}.`,
    "No-obligation written quote. Fully insured and vetted surveyors.",
  ]
    .filter((line) => line !== "")
    .join("\n");

  const lines: string[] = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Apex Roofing & Property Care//Booking//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${booking.bookingRef}@${siteConfig.url.replace(/^https?:\/\//, "")}`,
    `DTSTAMP:${utcStamp(new Date())}`,
    `DTSTART:${localDateTime(booking.scheduledDate, start)}`,
    `DTEND:${localDateTime(booking.scheduledDate, end)}`,
    `SUMMARY:${escapeIcsText(`Roof survey — ${siteConfig.name} (${booking.bookingRef})`)}`,
    `LOCATION:${escapeIcsText(address)}`,
    `DESCRIPTION:${escapeIcsText(description)}`,
    `STATUS:CONFIRMED`,
    `TRANSP:OPAQUE`,
    `URL:${siteConfig.url}/book`,
    "BEGIN:VALARM",
    "TRIGGER:-PT24H",
    "ACTION:DISPLAY",
    `DESCRIPTION:${escapeIcsText(`Roof survey tomorrow — ${booking.bookingRef}`)}`,
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ];

  return lines.map(foldLine).join("\r\n") + "\r\n";
}

export function downloadBookingIcs(booking: IcsBooking): void {
  if (typeof document === "undefined") return;

  const content = buildBookingIcs(booking);
  const blob = new Blob([content], { type: "text/calendar;charset=utf-8" });
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = objectUrl;
  link.download = `apex-roofing-${booking.bookingRef}.ics`;
  link.rel = "noopener";
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
}
