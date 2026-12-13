CREATE TABLE "connected_app_policies" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"agency_id" uuid NOT NULL,
	"revision" integer DEFAULT 0 NOT NULL,
	"staff_enabled" boolean DEFAULT false NOT NULL,
	"applications" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "connected_app_policies_agency_key" UNIQUE("agency_id"),
	CONSTRAINT "connected_app_policies_agency_id_id_key" UNIQUE("agency_id","id"),
	CONSTRAINT "connected_app_policies_revision" CHECK ("connected_app_policies"."revision" >= 0)
);
--> statement-breakpoint
ALTER TABLE "connected_app_policies" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "connected_app_policies" ADD CONSTRAINT "connected_app_policies_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE POLICY "tenant_isolation" ON "connected_app_policies" AS PERMISSIVE FOR ALL TO public USING ("connected_app_policies"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid) WITH CHECK ("connected_app_policies"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid);