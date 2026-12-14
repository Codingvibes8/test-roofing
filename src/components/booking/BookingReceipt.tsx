import { CalendarDays, MapPin, Phone, User } from "lucide-react";
import type { ReactNode } from "react";

import { BookingIcon } from "@/components/booking/ui/icons";
import {
  BUILDING_HEIGHT_MAP,
  CONTACT_METHOD_OPTIONS,
  PROPERTY_TYPE_OPTIONS,
  ROOF_MATERIAL_MAP,
  SERVICE_OPTION_MAP,
  TIME_WINDOW_MAP,
  URGENCY_OPTION_MAP,
  type BuildingHeight,
  type IssueFlag,
  type PreferredContact,
  type PropertyType,
  type RoofMaterial,
  type ServiceType,
  type TimeWindow,
  type UrgencyTier,
} from "@/lib/constants/booking-options";
import { formatLongDate } from "@/lib/booking/dates";

export interface ReceiptData {
  serviceType?: ServiceType;
  propertyType?: PropertyType;
  urgencyTier?: UrgencyTier;
  roofMaterial?: RoofMaterial;
  buildingHeight?: BuildingHeight;
  issueFlags?: IssueFlag[];
  postcode?: string;
  addressLine1?: string;
  addressLine2?: string | null;
  city?: string;
  scheduledDate?: string;
  timeWindow?: TimeWindow;
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
  preferredContact?: PreferredContact;
}

interface BookingReceiptProps {
  data: ReceiptData;
  className?: string;
}

const URGENCY_TONE_CLASSES: Readonly<Record<UrgencyTier, string>> = {
  emergency: "bg-red-100 text-red-800 ring-red-200",
  priority: "bg-amber-100 text-amber-800 ring-amber-200",
  standard: "bg-ink-950 text-white ring-ink-950",
  routine: "bg-slate-100 text-slate-700 ring-slate-200",
};

const ISSUE_LABELS: Readonly<Record<IssueFlag, string>> = {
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

function Row({
  icon,
  label,
  children,
  muted = false,
}: {
  icon: ReactNode;
  label: string;
  children: ReactNode;
  muted?: boolean;
}) {
  return (
    <div className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
      <span
        aria-hidden="true"
        className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600"
      >
        {icon}
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500">
          {label}
        </p>
        <div
          className={`mt-0.5 text-sm leading-snug ${
            muted ? "text-slate-400" : "font-medium text-ink-950"
          }`}
        >
          {children}
        </div>
      </div>
    </div>
  );
}

/**
 * Live booking receipt. Renders partial draft data in the sidebar and full
 * persisted data on the confirmation screen, using identical labels so what
 * the customer sees before submitting matches what they receive afterwards.
 */
export function BookingReceipt({ data, className }: BookingReceiptProps) {
  const service = data.serviceType ? SERVICE_OPTION_MAP[data.serviceType] : null;
  const urgency = data.urgencyTier ? URGENCY_OPTION_MAP[data.urgencyTier] : service ? URGENCY_OPTION_MAP[service.urgencyTier] : null;
  const propertyTitle = data.propertyType
    ? PROPERTY_TYPE_OPTIONS.find((option) => option.value === data.propertyType)?.title
    : null;
  const materialLabel = data.roofMaterial ? ROOF_MATERIAL_MAP[data.roofMaterial].label : null;
  const accessLabel = data.buildingHeight ? BUILDING_HEIGHT_MAP[data.buildingHeight].label : null;
  const address = [data.addressLine1, data.addressLine2, data.city, data.postcode]
    .filter((part): part is string => Boolean(part && part.trim()))
    .join(", ");
  const windowOption = data.timeWindow ? TIME_WINDOW_MAP[data.timeWindow] : null;
  const contactMethod = data.preferredContact
    ? CONTACT_METHOD_OPTIONS.find((option) => option.value === data.preferredContact)?.label
    : null;

  const propertySummary = [propertyTitle, materialLabel].filter(Boolean).join(" · ");

  return (
    <div className={className}>
      <div className="divide-y divide-slate-200">
        {/* Service */}
        <Row
          icon={
            service ? (
              <BookingIcon name={service.icon} className="h-4 w-4" />
            ) : (
              <BookingIcon name="Wrench" className="h-4 w-4" />
            )
          }
          label="Service"
          muted={!service}
        >
          {service ? (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <span>{service.title}</span>
              </div>
              {urgency ? (
                <span
                  className={`mt-1.5 inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] ring-1 ring-inset ${
                    URGENCY_TONE_CLASSES[urgency.value]
                  }`}
                >
                  {urgency.label} · {urgency.sla}
                </span>
              ) : null}
              {data.issueFlags && data.issueFlags.length > 0 ? (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {data.issueFlags.slice(0, 4).map((flag) => (
                    <span
                      key={flag}
                      className="rounded-md bg-brand-50 px-1.5 py-0.5 text-[10px] font-semibold text-brand-800 ring-1 ring-inset ring-brand-100"
                    >
                      {ISSUE_LABELS[flag]}
                    </span>
                  ))}
                  {data.issueFlags.length > 4 ? (
                    <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                      +{data.issueFlags.length - 4} more
                    </span>
                  ) : null}
                </div>
              ) : null}
            </>
          ) : (
            "Not selected yet"
          )}
        </Row>

        {/* Property + roof */}
        <Row
          icon={<BookingIcon name="Layers" className="h-4 w-4" />}
          label="Property & roof"
          muted={!propertySummary && !accessLabel}
        >
          {propertySummary || accessLabel ? (
            <div className="space-y-0.5">
              {propertySummary ? <p>{propertySummary}</p> : null}
              {accessLabel ? <p className="text-xs font-normal text-slate-600">{accessLabel}</p> : null}
            </div>
          ) : (
            "Not selected yet"
          )}
        </Row>

        {/* Address */}
        <Row icon={<MapPin className="h-4 w-4" />} label="Location" muted={!address}>
          {address || "Not added yet"}
        </Row>

        {/* Appointment */}
        <Row
          icon={<CalendarDays className="h-4 w-4" />}
          label="Appointment"
          muted={!data.scheduledDate || !windowOption}
        >
          {data.scheduledDate && windowOption ? (
            <div>
              <p>{formatLongDate(data.scheduledDate)}</p>
              <p className="mt-0.5 text-xs font-normal text-slate-600">
                {windowOption.value === "priority_dispatch"
                  ? `${windowOption.label} — ${windowOption.end}`
                  : `${windowOption.label}, ${windowOption.start}–${windowOption.end}`}
              </p>
            </div>
          ) : (
            "Not scheduled yet"
          )}
        </Row>

        {/* Contact */}
        <Row
          icon={<User className="h-4 w-4" />}
          label="Contact"
          muted={!data.customerName && !data.customerEmail && !data.customerPhone}
        >
          {data.customerName || data.customerEmail || data.customerPhone ? (
            <div className="space-y-0.5">
              {data.customerName ? <p>{data.customerName}</p> : null}
              {data.customerEmail ? (
                <p className="break-all text-xs font-normal text-slate-600">{data.customerEmail}</p>
              ) : null}
              {data.customerPhone ? (
                <p className="flex items-center gap-1.5 font-mono text-xs font-normal text-slate-600">
                  <Phone className="h-3 w-3" aria-hidden="true" />
                  {data.customerPhone}
                </p>
              ) : null}
              {contactMethod ? (
                <p className="text-xs font-normal text-slate-500">Prefers: {contactMethod}</p>
              ) : null}
            </div>
          ) : (
            "Not added yet"
          )}
        </Row>
      </div>
    </div>
  );
}
