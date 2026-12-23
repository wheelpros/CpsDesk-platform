CREATE TABLE "known_devices" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"agency_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"token_hash" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_seen_at" timestamp with time zone DEFAULT now() NOT NULL,
	"forgotten_at" timestamp with time zone,
	CONSTRAINT "known_devices_agency_id_id_key" UNIQUE("agency_id","id"),
	CONSTRAINT "known_devices_user_token_key" UNIQUE("agency_id","user_id","token_hash")
);
--> statement-breakpoint
ALTER TABLE "known_devices" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "sessions" ADD COLUMN "device_hash" text;--> statement-breakpoint
ALTER TABLE "known_devices" ADD CONSTRAINT "known_devices_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "known_devices" ADD CONSTRAINT "known_devices_user_fk" FOREIGN KEY ("agency_id","user_id") REFERENCES "public"."users"("agency_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "known_devices_agency_id_idx" ON "known_devices" USING btree ("agency_id");--> statement-breakpoint
CREATE POLICY "tenant_isolation" ON "known_devices" AS PERMISSIVE FOR ALL TO public USING ("known_devices"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid) WITH CHECK ("known_devices"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid);