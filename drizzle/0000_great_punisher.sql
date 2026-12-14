CREATE TYPE "public"."booking_status" AS ENUM('pending', 'confirmed', 'dispatched', 'completed', 'cancelled');--> statement-breakpoint
CREATE TYPE "public"."building_height" AS ENUM('one_storey', 'two_storey', 'three_plus', 'difficult_access');--> statement-breakpoint
CREATE TYPE "public"."preferred_contact" AS ENUM('phone', 'sms', 'email');--> statement-breakpoint
CREATE TYPE "public"."property_type" AS ENUM('residential', 'commercial');--> statement-breakpoint
CREATE TYPE "public"."roof_material" AS ENUM('asphalt_shingles', 'clay_concrete_tiles', 'natural_slate', 'flat_epdm_grp', 'metal', 'unknown');--> statement-breakpoint
CREATE TYPE "public"."service_type" AS ENUM('emergency_leak', 'full_replacement', 'targeted_repair', 'routine_inspection');--> statement-breakpoint
CREATE TYPE "public"."service_zone" AS ENUM('primary', 'extended');--> statement-breakpoint
CREATE TYPE "public"."time_window" AS ENUM('morning', 'midday', 'afternoon', 'priority_dispatch');--> statement-breakpoint
CREATE TYPE "public"."urgency_tier" AS ENUM('emergency', 'priority', 'standard', 'routine');--> statement-breakpoint
CREATE TABLE "bookings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"booking_ref" varchar(24) NOT NULL,
	"service_type" "service_type" NOT NULL,
	"property_type" "property_type" NOT NULL,
	"urgency_tier" "urgency_tier" NOT NULL,
	"roof_material" "roof_material" NOT NULL,
	"building_height" "building_height" NOT NULL,
	"issue_flags" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"notes" text,
	"postcode" varchar(12) NOT NULL,
	"address_line_1" varchar(160) NOT NULL,
	"address_line_2" varchar(160),
	"city" varchar(80) NOT NULL,
	"service_zone" "service_zone" NOT NULL,
	"scheduled_date" date NOT NULL,
	"time_window" time_window NOT NULL,
	"customer_name" varchar(120) NOT NULL,
	"customer_email" varchar(254) NOT NULL,
	"customer_phone" varchar(32) NOT NULL,
	"preferred_contact" "preferred_contact" NOT NULL,
	"status" "booking_status" DEFAULT 'confirmed' NOT NULL,
	"email_sent" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX "bookings_booking_ref_idx" ON "bookings" USING btree ("booking_ref");--> statement-breakpoint
CREATE INDEX "bookings_slot_idx" ON "bookings" USING btree ("scheduled_date","time_window");--> statement-breakpoint
CREATE INDEX "bookings_customer_email_idx" ON "bookings" USING btree ("customer_email");--> statement-breakpoint
CREATE INDEX "bookings_created_at_idx" ON "bookings" USING btree ("created_at");