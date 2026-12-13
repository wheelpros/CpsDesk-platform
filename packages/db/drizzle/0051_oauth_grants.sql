CREATE TABLE "oauth_grants" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"agency_id" uuid NOT NULL,
	"session_id" uuid NOT NULL,
	"provider_hash" text NOT NULL,
	"application_id" text NOT NULL,
	"consent" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"revoked_at" timestamp with time zone,
	CONSTRAINT "oauth_grants_agency_id_id_key" UNIQUE("agency_id","id"),
	CONSTRAINT "oauth_grants_provider_key" UNIQUE("agency_id","provider_hash"),
	CONSTRAINT "oauth_grants_digest" CHECK ("oauth_grants"."provider_hash" ~ '^[0-9a-f]{64}$'),
	CONSTRAINT "oauth_grants_expiry" CHECK ("oauth_grants"."expires_at" > "oauth_grants"."created_at")
);
--> statement-breakpoint
ALTER TABLE "oauth_grants" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "oauth_grants" ADD CONSTRAINT "oauth_grants_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "oauth_grants" ADD CONSTRAINT "oauth_grants_session_fk" FOREIGN KEY ("agency_id","session_id") REFERENCES "public"."sessions"("agency_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "oauth_grants_session_idx" ON "oauth_grants" USING btree ("agency_id","session_id");--> statement-breakpoint
CREATE POLICY "tenant_isolation" ON "oauth_grants" AS PERMISSIVE FOR ALL TO public USING ("oauth_grants"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid) WITH CHECK ("oauth_grants"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid);