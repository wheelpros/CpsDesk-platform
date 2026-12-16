CREATE TABLE "client_logos" (
	"agency_id" uuid NOT NULL,
	"client_account_id" uuid NOT NULL,
	"content_type" text NOT NULL,
	"content" "bytea" NOT NULL,
	"sha256" text NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "client_logos_agency_id_client_account_id_pk" PRIMARY KEY("agency_id","client_account_id"),
	CONSTRAINT "client_logos_content_type_check" CHECK ("client_logos"."content_type" in ('image/png', 'image/jpeg', 'image/webp')),
	CONSTRAINT "client_logos_size_check" CHECK (octet_length("client_logos"."content") <= 1048576)
);
--> statement-breakpoint
ALTER TABLE "client_logos" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "client_logos" ADD CONSTRAINT "client_logos_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "client_logos" ADD CONSTRAINT "client_logos_account_fk" FOREIGN KEY ("agency_id","client_account_id") REFERENCES "public"."client_accounts"("agency_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE POLICY "tenant_isolation" ON "client_logos" AS PERMISSIVE FOR ALL TO public USING ("client_logos"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid) WITH CHECK ("client_logos"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid);