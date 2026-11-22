CREATE TABLE "agency_logos" (
	"agency_id" uuid NOT NULL,
	"variant" text NOT NULL,
	"content_type" text NOT NULL,
	"content" "bytea" NOT NULL,
	"sha256" text NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "agency_logos_agency_id_variant_pk" PRIMARY KEY("agency_id","variant"),
	CONSTRAINT "agency_logos_variant_check" CHECK ("agency_logos"."variant" in ('light', 'dark')),
	CONSTRAINT "agency_logos_content_type_check" CHECK ("agency_logos"."content_type" in ('image/png', 'image/jpeg', 'image/webp')),
	CONSTRAINT "agency_logos_size_check" CHECK (octet_length("agency_logos"."content") <= 524288)
);
--> statement-breakpoint
ALTER TABLE "agency_logos" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "agencies" ADD COLUMN "brand_color" text;--> statement-breakpoint
ALTER TABLE "agency_logos" ADD CONSTRAINT "agency_logos_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "agencies" ADD CONSTRAINT "agencies_brand_color_format" CHECK ("agencies"."brand_color" ~ '^#[0-9a-f]{6}$');--> statement-breakpoint
CREATE POLICY "tenant_isolation" ON "agency_logos" AS PERMISSIVE FOR ALL TO public USING ("agency_logos"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid) WITH CHECK ("agency_logos"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid);