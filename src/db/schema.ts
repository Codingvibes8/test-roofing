import { sql } from "drizzle-orm";
import {
  boolean,
  date,
  index,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";

import {
  BOOKING_STATUSES,
  BUILDING_HEIGHTS,
  PREFERRED_CONTACTS,
  PROPERTY_TYPES,
  ROOF_MATERIALS,
  SERVICE_TYPES,
  SERVICE_ZONES,
  TIME_WINDOWS,
  URGENCY_TIERS,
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
} from "../lib/constants/booking-options";

/* -------------------------------------------------------------------------- */
/*  Postgres enums                                                            */
/* -------------------------------------------------------------------------- */

export const serviceTypeEnum = pgEnum("service_type", SERVICE_TYPES);
export const propertyTypeEnum = pgEnum("property_type", PROPERTY_TYPES);
export const urgencyTierEnum = pgEnum("urgency_tier", URGENCY_TIERS);
export const roofMaterialEnum = pgEnum("roof_material", ROOF_MATERIALS);
export const buildingHeightEnum = pgEnum("building_height", BUILDING_HEIGHTS);
export const timeWindowEnum = pgEnum("time_window", TIME_WINDOWS);
export const serviceZoneEnum = pgEnum("service_zone", SERVICE_ZONES);
export const preferredContactEnum = pgEnum("preferred_contact", PREFERRED_CONTACTS);
export const bookingStatusEnum = pgEnum("booking_status", BOOKING_STATUSES);

/* -------------------------------------------------------------------------- */
/*  Bookings table                                                            */
/* -------------------------------------------------------------------------- */

export const bookings = pgTable(
  "bookings",
  {
    id: uuid("id").primaryKey().defaultRandom(),

    /** Human-readable reference, e.g. RF-2026-8492. Unique + indexed. */
    bookingRef: varchar("booking_ref", { length: 24 }).notNull(),

    serviceType: serviceTypeEnum("service_type").notNull(),
    propertyType: propertyTypeEnum("property_type").notNull(),
    urgencyTier: urgencyTierEnum("urgency_tier").notNull(),

    roofMaterial: roofMaterialEnum("roof_material").notNull(),
    buildingHeight: buildingHeightEnum("building_height").notNull(),
    issueFlags: jsonb("issue_flags").$type<IssueFlag[]>().notNull().default(sql`'[]'::jsonb`),
    notes: text("notes"),

    postcode: varchar("postcode", { length: 12 }).notNull(),
    addressLine1: varchar("address_line_1", { length: 160 }).notNull(),
    addressLine2: varchar("address_line_2", { length: 160 }),
    city: varchar("city", { length: 80 }).notNull(),
    serviceZone: serviceZoneEnum("service_zone").notNull(),

    scheduledDate: date("scheduled_date", { mode: "string" }).notNull(),
    timeWindow: timeWindowEnum("time_window").notNull(),

    customerName: varchar("customer_name", { length: 120 }).notNull(),
    customerEmail: varchar("customer_email", { length: 254 }).notNull(),
    customerPhone: varchar("customer_phone", { length: 32 }).notNull(),
    preferredContact: preferredContactEnum("preferred_contact").notNull(),

    status: bookingStatusEnum("status").notNull().default("confirmed"),
    emailSent: boolean("email_sent").notNull().default(false),

    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("bookings_booking_ref_idx").on(table.bookingRef),
    index("bookings_slot_idx").on(table.scheduledDate, table.timeWindow),
    index("bookings_customer_email_idx").on(table.customerEmail),
    index("bookings_created_at_idx").on(table.createdAt),
  ]
);

/* -------------------------------------------------------------------------- */
/*  Inferred types + drizzle-zod schemas                                      */
/* -------------------------------------------------------------------------- */

export type BookingRecord = typeof bookings.$inferSelect;
export type NewBookingRecord = typeof bookings.$inferInsert;

export const insertBookingSchema = createInsertSchema(bookings);
export const selectBookingSchema = createSelectSchema(bookings);

export type BookingInsert = typeof insertBookingSchema.type;

/** Re-exported DB enum value types for server-side modules. */
export type {
  BookingStatus,
  BuildingHeight,
  PreferredContact,
  PropertyType,
  RoofMaterial,
  ServiceType,
  ServiceZone,
  TimeWindow,
  UrgencyTier,
};
