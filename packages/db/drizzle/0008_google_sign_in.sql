CREATE TABLE "oauth_logins" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"agency_id" uuid NOT NULL,
	"provider" text NOT NULL,
	"state_hash" text NOT NULL,
	"browser_hash" text NOT NULL,
	"code_verifier" text NOT NULL,
	"nonce" text NOT NULL,
	"return_origin" text NOT NULL,
	"redirect_path" text NOT NULL,
	"user_id" uuid,
	"handoff_hash" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"used_at" timestamp with time zone,
	CONSTRAINT "oauth_logins_provider_check" CHECK ("oauth_logins"."provider" in ('google'))
);
--> statement-breakpoint
ALTER TABLE "oauth_logins" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "google_subject" text;--> statement-breakpoint
ALTER TABLE "oauth_logins" ADD CONSTRAINT "oauth_logins_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "oauth_logins" ADD CONSTRAINT "oauth_logins_user_fk" FOREIGN KEY ("agency_id","user_id") REFERENCES "public"."users"("agency_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "oauth_logins_agency_id_idx" ON "oauth_logins" USING btree ("agency_id");--> statement-breakpoint
CREATE UNIQUE INDEX "oauth_logins_state_hash_key" ON "oauth_logins" USING btree ("state_hash");--> statement-breakpoint
CREATE UNIQUE INDEX "oauth_logins_handoff_hash_key" ON "oauth_logins" USING btree ("handoff_hash");--> statement-breakpoint
CREATE UNIQUE INDEX "users_agency_google_subject_key" ON "users" USING btree ("agency_id","google_subject");--> statement-breakpoint
CREATE POLICY "tenant_isolation" ON "oauth_logins" AS PERMISSIVE FOR ALL TO public USING ("oauth_logins"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid) WITH CHECK ("oauth_logins"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid);