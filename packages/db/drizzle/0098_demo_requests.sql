CREATE TABLE "demo_requests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"agency_id" uuid NOT NULL,
	"name" text NOT NULL,
	"company" text NOT NULL,
	"email" text NOT NULL,
	"phone" text,
	"business_type" text,
	"message" text,
	"status" text DEFAULT 'new' NOT NULL,
	"note" text,
	"demo_link_id" uuid,
	"received_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "demo_requests_agency_id_id_key" UNIQUE("agency_id","id"),
	CONSTRAINT "demo_requests_demo_link_key" UNIQUE("agency_id","demo_link_id"),
	CONSTRAINT "demo_requests_name_length" CHECK (char_length("demo_requests"."name") between 1 and 120),
	CONSTRAINT "demo_requests_company_length" CHECK (char_length("demo_requests"."company") between 1 and 80),
	CONSTRAINT "demo_requests_email_length" CHECK (char_length("demo_requests"."email") between 3 and 254),
	CONSTRAINT "demo_requests_phone_length" CHECK (char_length("demo_requests"."phone") <= 40),
	CONSTRAINT "demo_requests_message_length" CHECK (char_length("demo_requests"."message") <= 2000),
	CONSTRAINT "demo_requests_note_length" CHECK (char_length("demo_requests"."note") <= 2000),
	CONSTRAINT "demo_requests_status_check" CHECK ("demo_requests"."status" in ('new', 'contacted', 'demo_sent', 'closed')),
	CONSTRAINT "demo_requests_business_type_check" CHECK ("demo_requests"."business_type" in ('marketing_agency', 'creative_studio', 'consultancy', 'accounting', 'law_firm', 'architecture'))
);
--> statement-breakpoint
ALTER TABLE "demo_requests" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "demo_requests" ADD CONSTRAINT "demo_requests_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "demo_requests_status_idx" ON "demo_requests" USING btree ("agency_id","status","received_at");--> statement-breakpoint
CREATE INDEX "demo_requests_received_idx" ON "demo_requests" USING btree ("agency_id","received_at");--> statement-breakpoint
CREATE POLICY "tenant_isolation" ON "demo_requests" AS PERMISSIVE FOR ALL TO public USING ("demo_requests"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid) WITH CHECK ("demo_requests"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid);