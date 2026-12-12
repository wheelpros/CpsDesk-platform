CREATE TABLE "departments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"agency_id" uuid NOT NULL,
	"name" text NOT NULL,
	"archived_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "departments_agency_id_id_key" UNIQUE("agency_id","id"),
	CONSTRAINT "departments_name_length" CHECK (char_length("departments"."name") between 1 and 80)
);
--> statement-breakpoint
ALTER TABLE "departments" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "login_slides" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"agency_id" uuid NOT NULL,
	"position" integer NOT NULL,
	"title" text NOT NULL,
	"subtitle" text,
	"hidden" boolean DEFAULT false NOT NULL,
	"content_type" text NOT NULL,
	"content" "bytea" NOT NULL,
	"sha256" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "login_slides_agency_id_id_key" UNIQUE("agency_id","id"),
	CONSTRAINT "login_slides_title_length" CHECK (char_length("login_slides"."title") between 1 and 80),
	CONSTRAINT "login_slides_subtitle_length" CHECK (char_length("login_slides"."subtitle") <= 160),
	CONSTRAINT "login_slides_content_type_check" CHECK ("login_slides"."content_type" = 'image/webp'),
	CONSTRAINT "login_slides_size_check" CHECK (octet_length("login_slides"."content") <= 2097152)
);
--> statement-breakpoint
ALTER TABLE "login_slides" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "agencies" ADD COLUMN "legal_name" text;--> statement-breakpoint
ALTER TABLE "agencies" ADD COLUMN "website_url" text;--> statement-breakpoint
ALTER TABLE "agencies" ADD COLUMN "support_email" text;--> statement-breakpoint
ALTER TABLE "agencies" ADD COLUMN "support_whatsapp" text;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "department_id" uuid;--> statement-breakpoint
ALTER TABLE "departments" ADD CONSTRAINT "departments_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "login_slides" ADD CONSTRAINT "login_slides_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "departments_agency_id_idx" ON "departments" USING btree ("agency_id");--> statement-breakpoint
CREATE UNIQUE INDEX "departments_agency_name_key" ON "departments" USING btree ("agency_id",lower("name"));--> statement-breakpoint
CREATE INDEX "login_slides_agency_id_idx" ON "login_slides" USING btree ("agency_id","position");--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_department_fk" FOREIGN KEY ("agency_id","department_id") REFERENCES "public"."departments"("agency_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "agencies" ADD CONSTRAINT "agencies_name_length" CHECK (char_length("agencies"."name") between 1 and 80);--> statement-breakpoint
ALTER TABLE "agencies" ADD CONSTRAINT "agencies_name_ar_length" CHECK (char_length("agencies"."name_ar") between 1 and 80);--> statement-breakpoint
ALTER TABLE "agencies" ADD CONSTRAINT "agencies_legal_name_length" CHECK (char_length("agencies"."legal_name") <= 150);--> statement-breakpoint
ALTER TABLE "agencies" ADD CONSTRAINT "agencies_website_url_length" CHECK (char_length("agencies"."website_url") <= 300);--> statement-breakpoint
ALTER TABLE "agencies" ADD CONSTRAINT "agencies_support_email_length" CHECK (char_length("agencies"."support_email") <= 254);--> statement-breakpoint
ALTER TABLE "agencies" ADD CONSTRAINT "agencies_support_whatsapp_length" CHECK (char_length("agencies"."support_whatsapp") <= 40);--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_department_check" CHECK ("users"."department_id" is null or "users"."kind" = 'staff');--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_reports_to_self_check" CHECK ("users"."reports_to" is distinct from "users"."id");--> statement-breakpoint
CREATE POLICY "tenant_isolation" ON "departments" AS PERMISSIVE FOR ALL TO public USING ("departments"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid) WITH CHECK ("departments"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "tenant_isolation" ON "login_slides" AS PERMISSIVE FOR ALL TO public USING ("login_slides"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid) WITH CHECK ("login_slides"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid);