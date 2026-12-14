import "server-only";

import { Resend } from "resend";

import { siteConfig } from "@/data/siteData";
import {
  BUILDING_HEIGHT_MAP,
  PROPERTY_TYPE_OPTIONS,
  ROOF_MATERIAL_MAP,
  SERVICE_OPTION_MAP,
  SERVICE_ZONE_OPTIONS,
  TIME_WINDOW_MAP,
  URGENCY_OPTION_MAP,
  CONTACT_METHOD_OPTIONS,
  type BookingStatus,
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
import { formatLongDate, formatMediumDate } from "@/lib/booking/dates";

/* -------------------------------------------------------------------------- */
/*  Types                                                                     */
/* -------------------------------------------------------------------------- */

export interface BookingEmailPayload {
  bookingRef: string;
  serviceType: ServiceType;
  propertyType: PropertyType;
  urgencyTier: UrgencyTier;
  roofMaterial: RoofMaterial;
  buildingHeight: BuildingHeight;
  issueFlags: IssueFlag[];
  notes: string | null;
  postcode: string;
  addressLine1: string;
  addressLine2: string | null;
  city: string;
  serviceZone: ServiceZone;
  scheduledDate: string;
  timeWindow: TimeWindow;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  preferredContact: PreferredContact;
  status: BookingStatus;
}

export interface BookingEmailResult {
  customerSent: boolean;
  dispatchSent: boolean;
  error: string | null;
}

/* -------------------------------------------------------------------------- */
/*  Formatting helpers                                                        */
/* -------------------------------------------------------------------------- */

const BRAND = {
  ink: "#0b0f14",
  inkSoft: "#1a212b",
  slate: "#475569",
  slateLight: "#64748b",
  line: "#e2e8f0",
  surface: "#f5f6f8",
  brand: "#cd5c3f",
  brandDark: "#933b26",
  brandTint: "#fdf3f0",
  danger: "#b42318",
  dangerTint: "#fef3f2",
  success: "#067647",
  successTint: "#ecfdf3",
} as const;

const FONT_STACK =
  "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === "string") return error;
  return "Unknown email error";
}

function propertyLabel(propertyType: PropertyType): string {
  return PROPERTY_TYPE_OPTIONS.find((option) => option.value === propertyType)?.title ?? propertyType;
}

function contactLabel(preferredContact: PreferredContact): string {
  return (
    CONTACT_METHOD_OPTIONS.find((option) => option.value === preferredContact)?.label ??
    preferredContact
  );
}

function windowLabel(timeWindow: TimeWindow): string {
  const window = TIME_WINDOW_MAP[timeWindow];
  return timeWindow === "priority_dispatch"
    ? window.label
    : `${window.label} (${window.start}–${window.end})`;
}

function addressLines(booking: BookingEmailPayload): string[] {
  return [
    booking.addressLine1,
    booking.addressLine2,
    booking.city,
    booking.postcode,
  ].filter((line): line is string => Boolean(line && line.trim()));
}

function issueChips(flags: IssueFlag[]): string {
  if (flags.length === 0) {
    return `<span style="display:inline-block;padding:5px 10px;border-radius:999px;background:${BRAND.surface};color:${BRAND.slate};font-size:12px;">No specific issues flagged</span>`;
  }

  const labels: Record<IssueFlag, string> = {
    active_water_ingress: "Active water ingress",
    storm_damage: "Storm damage",
    missing_or_slipped_tiles: "Missing / slipped tiles",
    flashing_failure: "Flashing failure",
    chimney_defect: "Chimney defect",
    guttering_damage: "Guttering / fascia",
    sagging_deck: "Sagging deck",
    ceiling_staining: "Ceiling staining",
    moss_or_algae: "Moss / algae",
    flat_roof_blistering: "Flat roof blistering",
    skylight_leak: "Skylight leak",
    insurance_claim: "Insurance claim",
    drone_survey_needed: "Drone survey needed",
  };

  return flags
    .map(
      (flag) =>
        `<span style="display:inline-block;margin:0 6px 6px 0;padding:5px 10px;border-radius:999px;background:${BRAND.brandTint};color:${BRAND.brandDark};font-size:12px;font-weight:600;">${escapeHtml(labels[flag])}</span>`
    )
    .join("");
}

function detailRow(label: string, value: string, options?: { mono?: boolean; strong?: boolean }): string {
  return `
    <tr>
      <td style="padding:11px 0;border-bottom:1px solid ${BRAND.line};vertical-align:top;width:42%;font-size:13px;line-height:1.5;color:${BRAND.slateLight};">${escapeHtml(label)}</td>
      <td style="padding:11px 0;border-bottom:1px solid ${BRAND.line};vertical-align:top;font-size:14px;line-height:1.5;color:${BRAND.ink};${options?.strong ? "font-weight:700;" : ""}${options?.mono ? "font-family:'SFMono-Regular',Consolas,monospace;" : ""}">${value}</td>
    </tr>`;
}

function detailTable(rows: string): string {
  return `<table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="border-collapse:collapse;">${rows}</table>`;
}

function emailShell(options: {
  preheader: string;
  headerLabel: string;
  headerTone: "brand" | "danger";
  body: string;
}): string {
  const headerBg = options.headerTone === "danger" ? BRAND.danger : BRAND.ink;

  return `<!doctype html>
<html lang="en-GB">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="x-apple-disable-message-reformatting" />
  <title>Apex Roofing &amp; Property Care</title>
  <style>
    @media only screen and (max-width: 620px) {
      .email-container { width: 100% !important; }
      .px { padding-left: 20px !important; padding-right: 20px !important; }
      .hero-title { font-size: 24px !important; line-height: 1.25 !important; }
      .stack { display: block !important; width: 100% !important; }
      .stack-pad { padding: 0 0 12px 0 !important; }
      .cta { display: block !important; width: 100% !important; text-align: center !important; }
    }
  </style>
</head>
<body style="margin:0;padding:0;background:${BRAND.surface};font-family:${FONT_STACK};-webkit-font-smoothing:antialiased;">
  <div style="display:none;font-size:1px;color:#ffffff;line-height:1px;max-height:0;max-width:0;opacity:0;overflow:hidden;">${escapeHtml(options.preheader)}</div>
  <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="background:${BRAND.surface};padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" class="email-container" cellpadding="0" cellspacing="0" width="600" style="width:600px;max-width:600px;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid ${BRAND.line};">
          <tr>
            <td style="background:${headerBg};padding:22px 32px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td style="vertical-align:middle;">
                    <span style="display:inline-block;width:34px;height:34px;line-height:34px;text-align:center;border-radius:9px;background:${BRAND.brand};color:#ffffff;font-size:16px;font-weight:800;">A</span>
                    <span style="display:inline-block;vertical-align:middle;margin-left:10px;">
                      <span style="display:block;color:#ffffff;font-size:15px;font-weight:800;letter-spacing:-0.01em;">APEX</span>
                      <span style="display:block;color:#eba492;font-size:9px;font-weight:600;letter-spacing:0.16em;text-transform:uppercase;">Roofing &amp; Property Care</span>
                    </span>
                  </td>
                  <td align="right" style="vertical-align:middle;color:#cbd5e1;font-size:11px;letter-spacing:0.08em;text-transform:uppercase;">${escapeHtml(options.headerLabel)}</td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td class="px" style="padding:32px 32px 8px 32px;">
              ${options.body}
            </td>
          </tr>
          <tr>
            <td class="px" style="padding:8px 32px 28px 32px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid ${BRAND.line};">
                <tr>
                  <td style="padding-top:18px;font-size:12px;line-height:1.6;color:${BRAND.slateLight};">
                    <strong style="color:${BRAND.slate};">${escapeHtml(siteConfig.name)}</strong><br />
                    ${escapeHtml(siteConfig.address.street)}, ${escapeHtml(siteConfig.address.locality)}, ${escapeHtml(siteConfig.address.postcode)}<br />
                    ${escapeHtml(siteConfig.phoneDisplay)} · ${escapeHtml(siteConfig.email)}
                  </td>
                  <td align="right" style="padding-top:18px;font-size:12px;line-height:1.6;color:${BRAND.slateLight};">
                    Rated ${siteConfig.rating}/5<br />
                    ${siteConfig.reviewCount} verified reviews
                  </td>
                </tr>
              </table>
              <p style="margin:16px 0 0 0;font-size:11px;line-height:1.6;color:#94a3b8;">
                You are receiving this transactional email because you booked a roof survey with
                ${escapeHtml(siteConfig.name)}. If this wasn't you, call us on ${escapeHtml(siteConfig.phoneDisplay)}.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

/* -------------------------------------------------------------------------- */
/*  Customer confirmation                                                     */
/* -------------------------------------------------------------------------- */

export function buildCustomerConfirmationEmail(booking: BookingEmailPayload): {
  subject: string;
  html: string;
  text: string;
} {
  const service = SERVICE_OPTION_MAP[booking.serviceType];
  const urgency = URGENCY_OPTION_MAP[booking.urgencyTier];
  const dateLabel = formatLongDate(booking.scheduledDate);
  const arrival = windowLabel(booking.timeWindow);
  const zone = SERVICE_ZONE_OPTIONS[booking.serviceZone];
  const isEmergency = booking.urgencyTier === "emergency";
  const fullAddress = addressLines(booking).join(", ");

  const subject = isEmergency
    ? `Emergency roof booking confirmed — ${booking.bookingRef}`
    : `Your roof survey is confirmed — ${booking.bookingRef}`;

  const urgencyBanner = isEmergency
    ? `<tr>
        <td style="padding:0 0 20px 0;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${BRAND.dangerTint};border:1px solid #fecdca;border-radius:12px;">
            <tr>
              <td style="padding:14px 16px;font-size:13px;line-height:1.55;color:${BRAND.danger};">
                <strong style="display:block;font-size:14px;margin-bottom:2px;">Priority dispatch requested</strong>
                A coordinator will call you within 60 minutes during operating hours. If water is entering
                the property now, call our 24/7 emergency line immediately.
              </td>
            </tr>
          </table>
        </td>
      </tr>`
    : "";

  const body = `
    ${urgencyBanner}
    <p style="margin:0 0 8px 0;font-size:11px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;color:${BRAND.brand};">Booking confirmed</p>
    <h1 class="hero-title" style="margin:0 0 12px 0;font-size:28px;line-height:1.2;letter-spacing:-0.02em;color:${BRAND.ink};">
      ${isEmergency ? "We're on it" : "You're booked in"}, ${escapeHtml(booking.customerName.split(" ")[0] ?? booking.customerName)}.
    </h1>
    <p style="margin:0 0 22px 0;font-size:15px;line-height:1.65;color:${BRAND.slate};">
      ${isEmergency ? "Your emergency request has been received and flagged for priority dispatch." : "Your survey is in the diary. Here is everything you need for the visit."}
      Keep this email for your records.
    </p>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 24px 0;background:${BRAND.ink};border-radius:12px;">
      <tr>
        <td style="padding:18px 20px;">
          <span style="display:block;font-size:10px;font-weight:700;letter-spacing:0.16em;text-transform:uppercase;color:#94a3b8;">Booking reference</span>
          <span style="display:block;margin-top:4px;font-family:'SFMono-Regular',Consolas,monospace;font-size:24px;font-weight:700;letter-spacing:0.04em;color:#ffffff;">${escapeHtml(booking.bookingRef)}</span>
          <span style="display:block;margin-top:6px;font-size:12px;color:#cbd5e1;">${escapeHtml(service.title)}</span>
        </td>
        <td align="right" style="padding:18px 20px;vertical-align:middle;">
          <span style="display:inline-block;padding:6px 11px;border-radius:999px;background:${isEmergency ? BRAND.danger : BRAND.brand};color:#ffffff;font-size:11px;font-weight:700;letter-spacing:0.05em;text-transform:uppercase;">${escapeHtml(urgency.label)}</span>
        </td>
      </tr>
    </table>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 24px 0;border:1px solid ${BRAND.line};border-radius:12px;">
      <tr>
        <td style="padding:18px 20px 8px 20px;">
          <span style="display:block;font-size:10px;font-weight:700;letter-spacing:0.16em;text-transform:uppercase;color:${BRAND.brand};">Appointment</span>
          <span style="display:block;margin-top:6px;font-size:18px;font-weight:700;color:${BRAND.ink};">${escapeHtml(dateLabel)}</span>
          <span style="display:block;margin-top:3px;font-size:14px;color:${BRAND.slate};">${escapeHtml(arrival)}</span>
          <span style="display:block;margin-top:8px;font-size:12px;color:${BRAND.slateLight};">${escapeHtml(zone.headline)}</span>
        </td>
      </tr>
      <tr>
        <td style="padding:0 20px 18px 20px;font-size:13px;line-height:1.6;color:${BRAND.slate};">
          ${escapeHtml(fullAddress)}
        </td>
      </tr>
    </table>

    <h2 style="margin:0 0 4px 0;font-size:15px;font-weight:700;color:${BRAND.ink};">Your booking summary</h2>
    ${detailTable(
      [
        detailRow("Service", escapeHtml(service.title), { strong: true }),
        detailRow("Property", escapeHtml(propertyLabel(booking.propertyType))),
        detailRow(
          "Roof profile",
          `${escapeHtml(ROOF_MATERIAL_MAP[booking.roofMaterial].label)} · ${escapeHtml(BUILDING_HEIGHT_MAP[booking.buildingHeight].label)}`
        ),
        detailRow("Contact preference", escapeHtml(contactLabel(booking.preferredContact))),
        detailRow("Phone", escapeHtml(booking.customerPhone), { mono: true }),
      ].join("")
    )}

    <h2 style="margin:24px 0 8px 0;font-size:15px;font-weight:700;color:${BRAND.ink};">Reported issues</h2>
    <div style="margin:0 0 24px 0;">${issueChips(booking.issueFlags)}</div>

    ${
      booking.notes
        ? `<div style="margin:0 0 24px 0;padding:14px 16px;background:${BRAND.surface};border-radius:10px;">
            <span style="display:block;font-size:10px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;color:${BRAND.slateLight};margin-bottom:4px;">Your notes</span>
            <span style="font-size:13px;line-height:1.6;color:${BRAND.slate};">${escapeHtml(booking.notes)}</span>
          </div>`
        : ""
    }

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 24px 0;background:${BRAND.surface};border-radius:12px;">
      <tr>
        <td style="padding:18px 20px;">
          <span style="display:block;font-size:10px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;color:${BRAND.slateLight};margin-bottom:10px;">What happens next</span>
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
            <tr>
              <td style="padding:0 0 8px 0;font-size:13px;line-height:1.6;color:${BRAND.slate};"><strong style="color:${BRAND.ink};">1.</strong> We confirm the exact arrival time by ${escapeHtml(contactLabel(booking.preferredContact).toLowerCase())}.</td>
            </tr>
            <tr>
              <td style="padding:0 0 8px 0;font-size:13px;line-height:1.6;color:${BRAND.slate};"><strong style="color:${BRAND.ink};">2.</strong> A fully insured surveyor inspects the roof and documents the issue.</td>
            </tr>
            <tr>
              <td style="padding:0;font-size:13px;line-height:1.6;color:${BRAND.slate};"><strong style="color:${BRAND.ink};">3.</strong> You receive a no-obligation written quote. Nothing is booked until you approve it.</td>
            </tr>
          </table>
        </td>
      </tr>
    </table>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 8px 0;">
      <tr>
        <td class="stack" style="padding-right:10px;">
          <a class="cta" href="tel:${escapeHtml(siteConfig.phone)}" style="display:inline-block;background:${BRAND.brand};color:#ffffff;text-decoration:none;font-size:14px;font-weight:700;padding:13px 20px;border-radius:999px;">Call ${escapeHtml(siteConfig.phoneDisplay)}</a>
        </td>
        <td class="stack stack-pad" align="right">
          <a class="cta" href="mailto:${escapeHtml(siteConfig.email)}" style="display:inline-block;background:#ffffff;color:${BRAND.ink};text-decoration:none;font-size:14px;font-weight:600;padding:12px 19px;border-radius:999px;border:1px solid ${BRAND.line};">Email the team</a>
        </td>
      </tr>
    </table>
    <p style="margin:14px 0 0 0;font-size:12px;line-height:1.6;color:${BRAND.slateLight};">
      Need to change or cancel? Reply to this email or call ${escapeHtml(siteConfig.phoneDisplay)}. Please give us as much notice as possible.
    </p>
  `;

  const text = [
    `APEX ROOFING & PROPERTY CARE — Booking confirmed`,
    ``,
    `Booking reference: ${booking.bookingRef}`,
    `Service: ${service.title}`,
    `Urgency: ${urgency.label}`,
    `Appointment: ${dateLabel}, ${arrival}`,
    `Address: ${fullAddress}`,
    ``,
    `Property: ${propertyLabel(booking.propertyType)}`,
    `Roof: ${ROOF_MATERIAL_MAP[booking.roofMaterial].label} / ${BUILDING_HEIGHT_MAP[booking.buildingHeight].label}`,
    `Contact preference: ${contactLabel(booking.preferredContact)}`,
    `Phone: ${booking.customerPhone}`,
    ``,
    booking.notes ? `Notes: ${booking.notes}` : "",
    ``,
    `What happens next:`,
    `1. We confirm the exact arrival time.`,
    `2. A fully insured surveyor inspects the roof.`,
    `3. You receive a no-obligation written quote.`,
    ``,
    `Call ${siteConfig.phoneDisplay} or email ${siteConfig.email}.`,
    `${siteConfig.name}, ${siteConfig.address.street}, ${siteConfig.address.locality}, ${siteConfig.address.postcode}`,
  ]
    .filter((line) => line !== "")
    .join("\n");

  return {
    subject,
    html: emailShell({
      preheader: `${service.title} on ${dateLabel} — reference ${booking.bookingRef}`,
      headerLabel: isEmergency ? "Priority dispatch" : "Booking confirmed",
      headerTone: isEmergency ? "danger" : "brand",
      body,
    }),
    text,
  };
}

/* -------------------------------------------------------------------------- */
/*  Internal dispatch alert                                                   */
/* -------------------------------------------------------------------------- */

export function buildDispatchAlertEmail(booking: BookingEmailPayload): {
  subject: string;
  html: string;
  text: string;
} {
  const service = SERVICE_OPTION_MAP[booking.serviceType];
  const urgency = URGENCY_OPTION_MAP[booking.urgencyTier];
  const isEmergency = booking.urgencyTier === "emergency";
  const fullAddress = addressLines(booking).join(", ");
  const dateLabel = formatMediumDate(booking.scheduledDate);

  const subject = isEmergency
    ? `[URGENT] Emergency booking ${booking.bookingRef} — ${booking.customerName} (${booking.postcode})`
    : `New booking ${booking.bookingRef} — ${service.shortTitle} — ${dateLabel}`;

  const body = `
    ${
      isEmergency
        ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 20px 0;background:${BRAND.dangerTint};border:1px solid #fecdca;border-radius:12px;">
            <tr><td style="padding:14px 16px;font-size:13px;line-height:1.55;color:${BRAND.danger};"><strong style="display:block;font-size:15px;margin-bottom:2px;">[URGENT] Emergency leak / storm damage</strong>Priority dispatch required. Contact the customer within 60 minutes.</td></tr>
          </table>`
        : ""
    }
    <p style="margin:0 0 6px 0;font-size:11px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;color:${BRAND.brand};">New booking</p>
    <h1 style="margin:0 0 6px 0;font-size:24px;line-height:1.25;letter-spacing:-0.02em;color:${BRAND.ink};">${escapeHtml(booking.bookingRef)}</h1>
    <p style="margin:0 0 22px 0;font-size:14px;line-height:1.6;color:${BRAND.slate};">
      ${escapeHtml(service.title)} · ${escapeHtml(urgency.label)} tier<br />
      ${escapeHtml(dateLabel)} · ${escapeHtml(windowLabel(booking.timeWindow))}
    </p>

    <h2 style="margin:0 0 4px 0;font-size:14px;font-weight:700;color:${BRAND.ink};">Customer</h2>
    ${detailTable(
      [
        detailRow("Name", escapeHtml(booking.customerName), { strong: true }),
        detailRow(
          "Phone",
          `<a href="tel:${escapeHtml(booking.customerPhone.replace(/\s/g, ""))}" style="color:${BRAND.brandDark};text-decoration:none;font-weight:700;">${escapeHtml(booking.customerPhone)}</a>`,
          { mono: true }
        ),
        detailRow(
          "Email",
          `<a href="mailto:${escapeHtml(booking.customerEmail)}" style="color:${BRAND.brandDark};text-decoration:none;">${escapeHtml(booking.customerEmail)}</a>`
        ),
        detailRow("Preferred contact", escapeHtml(contactLabel(booking.preferredContact))),
      ].join("")
    )}

    <h2 style="margin:24px 0 4px 0;font-size:14px;font-weight:700;color:${BRAND.ink};">Property</h2>
    ${detailTable(
      [
        detailRow("Address", escapeHtml(fullAddress), { strong: true }),
        detailRow("Postcode", escapeHtml(booking.postcode), { mono: true }),
        detailRow("Service zone", escapeHtml(SERVICE_ZONE_OPTIONS[booking.serviceZone].label)),
        detailRow("Property type", escapeHtml(propertyLabel(booking.propertyType))),
        detailRow("Roof material", escapeHtml(ROOF_MATERIAL_MAP[booking.roofMaterial].label)),
        detailRow("Height / access", escapeHtml(BUILDING_HEIGHT_MAP[booking.buildingHeight].label)),
      ].join("")
    )}

    <h2 style="margin:24px 0 8px 0;font-size:14px;font-weight:700;color:${BRAND.ink};">Issues</h2>
    <div style="margin:0 0 20px 0;">${issueChips(booking.issueFlags)}</div>

    ${
      booking.notes
        ? `<div style="margin:0 0 20px 0;padding:14px 16px;background:${BRAND.surface};border-radius:10px;">
            <span style="display:block;font-size:10px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;color:${BRAND.slateLight};margin-bottom:4px;">Customer notes</span>
            <span style="font-size:13px;line-height:1.6;color:${BRAND.slate};">${escapeHtml(booking.notes)}</span>
          </div>`
        : ""
    }

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      <tr>
        <td class="stack" style="padding-right:10px;">
          <a class="cta" href="tel:${escapeHtml(booking.customerPhone.replace(/\s/g, ""))}" style="display:inline-block;background:${BRAND.ink};color:#ffffff;text-decoration:none;font-size:14px;font-weight:700;padding:13px 20px;border-radius:999px;">Call customer</a>
        </td>
        <td class="stack stack-pad" align="right">
          <a class="cta" href="mailto:${escapeHtml(booking.customerEmail)}?subject=${encodeURIComponent(`Your Apex Roofing booking ${booking.bookingRef}`)}" style="display:inline-block;background:#ffffff;color:${BRAND.ink};text-decoration:none;font-size:14px;font-weight:600;padding:12px 19px;border-radius:999px;border:1px solid ${BRAND.line};">Email customer</a>
        </td>
      </tr>
    </table>
    <p style="margin:16px 0 0 0;font-size:12px;line-height:1.6;color:${BRAND.slateLight};">
      Reply to this email to reach the customer directly. Booking status: ${escapeHtml(booking.status)}.
    </p>
  `;

  const text = [
    isEmergency ? "[URGENT] EMERGENCY BOOKING" : "NEW BOOKING",
    ``,
    `Reference: ${booking.bookingRef}`,
    `Service: ${service.title}`,
    `Urgency: ${urgency.label}`,
    `Appointment: ${dateLabel}, ${windowLabel(booking.timeWindow)}`,
    ``,
    `Customer: ${booking.customerName}`,
    `Phone: ${booking.customerPhone}`,
    `Email: ${booking.customerEmail}`,
    `Preferred contact: ${contactLabel(booking.preferredContact)}`,
    ``,
    `Address: ${fullAddress}`,
    `Zone: ${SERVICE_ZONE_OPTIONS[booking.serviceZone].label}`,
    `Property: ${propertyLabel(booking.propertyType)}`,
    `Roof: ${ROOF_MATERIAL_MAP[booking.roofMaterial].label} / ${BUILDING_HEIGHT_MAP[booking.buildingHeight].label}`,
    ``,
    `Issues: ${booking.issueFlags.length > 0 ? booking.issueFlags.join(", ") : "None flagged"}`,
    booking.notes ? `Notes: ${booking.notes}` : "",
  ]
    .filter((line) => line !== "")
    .join("\n");

  return {
    subject,
    html: emailShell({
      preheader: `${service.title} — ${dateLabel} — ${booking.customerName}`,
      headerLabel: isEmergency ? "Urgent dispatch" : "Dispatch alert",
      headerTone: isEmergency ? "danger" : "brand",
      body,
    }),
    text,
  };
}

/* -------------------------------------------------------------------------- */
/*  Sending                                                                   */
/* -------------------------------------------------------------------------- */

export async function sendBookingEmails(booking: BookingEmailPayload): Promise<BookingEmailResult> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.BOOKING_FROM_EMAIL;
  const dispatchTo = process.env.DISPATCH_ALERT_EMAIL;

  if (!apiKey || !from) {
    const missing = [!apiKey && "RESEND_API_KEY", !from && "BOOKING_FROM_EMAIL"]
      .filter(Boolean)
      .join(", ");
    console.error(`[booking-email] Missing environment configuration: ${missing}. Booking ${booking.bookingRef} saved with emailSent=false.`);
    return {
      customerSent: false,
      dispatchSent: false,
      error: `Email configuration missing: ${missing}`,
    };
  }

  const resend = new Resend(apiKey);
  const customerEmail = buildCustomerConfirmationEmail(booking);
  const dispatchEmail = buildDispatchAlertEmail(booking);

  const [customerResult, dispatchResult] = await Promise.allSettled([
    resend.emails.send({
      from,
      to: booking.customerEmail,
      subject: customerEmail.subject,
      html: customerEmail.html,
      text: customerEmail.text,
      tags: [
        { name: "type", value: "booking-confirmation" },
        { name: "urgency", value: booking.urgencyTier },
      ],
    }),
    dispatchTo
      ? resend.emails.send({
          from,
          to: dispatchTo,
          replyTo: booking.customerEmail,
          subject: dispatchEmail.subject,
          html: dispatchEmail.html,
          text: dispatchEmail.text,
          tags: [
            { name: "type", value: "dispatch-alert" },
            { name: "urgency", value: booking.urgencyTier },
          ],
        })
      : Promise.resolve(null),
  ]);

  const errors: string[] = [];

  let customerSent = false;
  if (customerResult.status === "fulfilled") {
    if (customerResult.value.error) {
      errors.push(`Customer email: ${customerResult.value.error.message}`);
    } else {
      customerSent = true;
    }
  } else {
    errors.push(`Customer email: ${getErrorMessage(customerResult.reason)}`);
  }

  let dispatchSent = false;
  if (dispatchResult.status === "fulfilled") {
    if (dispatchResult.value === null) {
      console.warn(
        `[booking-email] DISPATCH_ALERT_EMAIL is not set. Dispatch alert for ${booking.bookingRef} was not sent.`
      );
    } else if (dispatchResult.value.error) {
      errors.push(`Dispatch email: ${dispatchResult.value.error.message}`);
    } else {
      dispatchSent = true;
    }
  } else {
    errors.push(`Dispatch email: ${getErrorMessage(dispatchResult.reason)}`);
  }

  const error = errors.length > 0 ? errors.join(" | ") : null;
  if (error) {
    console.error(`[booking-email] Booking ${booking.bookingRef} email issues: ${error}`);
  }

  return { customerSent, dispatchSent, error };
}
