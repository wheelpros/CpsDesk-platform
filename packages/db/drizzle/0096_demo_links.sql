CREATE TABLE "demo_links" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"agency_id" uuid NOT NULL,
	"code_hash" text NOT NULL,
	"visitor_name" text NOT NULL,
	"company" text NOT NULL,
	"email" text NOT NULL,
	"business_type" text NOT NULL,
	"days" integer NOT NULL,
	"copy_subdomain" text NOT NULL,
	"copy_agency_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"ready_at" timestamp with time zone,
	"failed_at" timestamp with time zone,
	"opened_at" timestamp with time zone,
	"ends_at" timestamp with time zone NOT NULL,
	"stopped_at" timestamp with time zone,
	"last_used_at" timestamp with time zone,
	"delete_requested_at" timestamp with time zone,
	CONSTRAINT "demo_links_agency_id_id_key" UNIQUE("agency_id","id"),
	CONSTRAINT "demo_links_visitor_name_length" CHECK (char_length("demo_links"."visitor_name") between 1 and 120),
	CONSTRAINT "demo_links_company_length" CHECK (char_length("demo_links"."company") between 1 and 80),
	CONSTRAINT "demo_links_email_length" CHECK (char_length("demo_links"."email") between 3 and 254),
	CONSTRAINT "demo_links_days_range" CHECK ("demo_links"."days" between 1 and 90),
	CONSTRAINT "demo_links_business_type_check" CHECK ("demo_links"."business_type" in ('marketing_agency', 'creative_studio', 'consultancy', 'accounting', 'law_firm', 'architecture')),
	CONSTRAINT "demo_links_copy_subdomain_format" CHECK ("demo_links"."copy_subdomain" ~ '^demo-[a-z0-9]{8}$')
);
--> statement-breakpoint
ALTER TABLE "demo_links" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "demo_copies" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"agency_id" uuid NOT NULL,
	"ends_at" timestamp with time zone NOT NULL,
	"last_used_at" timestamp with time zone,
	"added" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"deleted" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "demo_copies_agency_id_key" UNIQUE("agency_id"),
	CONSTRAINT "demo_copies_agency_id_id_key" UNIQUE("agency_id","id"),
	CONSTRAINT "demo_copies_added_object" CHECK (jsonb_typeof("demo_copies"."added") = 'object'),
	CONSTRAINT "demo_copies_deleted_object" CHECK (jsonb_typeof("demo_copies"."deleted") = 'object')
);
--> statement-breakpoint
ALTER TABLE "demo_copies" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "account_tokens" DROP CONSTRAINT "account_tokens_purpose_check";--> statement-breakpoint
ALTER TABLE "demo_links" ADD CONSTRAINT "demo_links_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "demo_links" ADD CONSTRAINT "demo_links_copy_agency_id_agencies_id_fk" FOREIGN KEY ("copy_agency_id") REFERENCES "public"."agencies"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "demo_copies" ADD CONSTRAINT "demo_copies_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "demo_links_agency_id_idx" ON "demo_links" USING btree ("agency_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "demo_links_code_hash_key" ON "demo_links" USING btree ("code_hash");--> statement-breakpoint
CREATE UNIQUE INDEX "demo_links_copy_subdomain_key" ON "demo_links" USING btree ("copy_subdomain");--> statement-breakpoint
CREATE UNIQUE INDEX "demo_links_copy_agency_id_key" ON "demo_links" USING btree ("copy_agency_id");--> statement-breakpoint
ALTER TABLE "account_tokens" ADD CONSTRAINT "account_tokens_purpose_check" CHECK ("account_tokens"."purpose" in ('password_reset', 'invite', 'email_change', 'demo_entry'));--> statement-breakpoint
CREATE POLICY "tenant_isolation" ON "demo_links" AS PERMISSIVE FOR ALL TO public USING ("demo_links"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid) WITH CHECK ("demo_links"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "tenant_isolation" ON "demo_copies" AS PERMISSIVE FOR ALL TO public USING ("demo_copies"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid) WITH CHECK ("demo_copies"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid);