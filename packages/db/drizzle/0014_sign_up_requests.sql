CREATE TABLE "sign_up_requests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"agency_id" uuid NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"company_name" text NOT NULL,
	"locale" text NOT NULL,
	"password_hash" text NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"decided_at" timestamp with time zone,
	"decided_by" uuid,
	CONSTRAINT "sign_up_requests_agency_id_id_key" UNIQUE("agency_id","id"),
	CONSTRAINT "sign_up_requests_status_check" CHECK ("sign_up_requests"."status" in ('pending', 'approved', 'declined')),
	CONSTRAINT "sign_up_requests_locale_check" CHECK ("sign_up_requests"."locale" in ('ar', 'en'))
);
--> statement-breakpoint
ALTER TABLE "sign_up_requests" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "sign_up_requests" ADD CONSTRAINT "sign_up_requests_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "sign_up_requests_agency_id_idx" ON "sign_up_requests" USING btree ("agency_id");--> statement-breakpoint
CREATE UNIQUE INDEX "sign_up_requests_pending_email_key" ON "sign_up_requests" USING btree ("agency_id",lower("email")) WHERE "sign_up_requests"."status" = 'pending';--> statement-breakpoint
CREATE POLICY "tenant_isolation" ON "sign_up_requests" AS PERMISSIVE FOR ALL TO public USING ("sign_up_requests"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid) WITH CHECK ("sign_up_requests"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid);