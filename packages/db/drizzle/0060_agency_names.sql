CREATE SCHEMA "platform";
--> statement-breakpoint
CREATE TABLE "platform"."agency_names" (
	"subdomain" text PRIMARY KEY NOT NULL,
	"agency_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "agency_names_lowercase" CHECK ("platform"."agency_names"."subdomain" = lower("platform"."agency_names"."subdomain"))
);
--> statement-breakpoint
ALTER TABLE "agencies" DROP CONSTRAINT "agencies_status_check";--> statement-breakpoint
ALTER TABLE "platform"."agency_names" ADD CONSTRAINT "agency_names_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "agency_names_agency_id_idx" ON "platform"."agency_names" USING btree ("agency_id");--> statement-breakpoint
ALTER TABLE "agencies" ADD CONSTRAINT "agencies_status_check" CHECK ("agencies"."status" in ('active', 'suspended', 'archived'));