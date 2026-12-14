CREATE TABLE "oauth_clients" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"agency_id" uuid NOT NULL,
	"client_id" text NOT NULL,
	"application_id" text NOT NULL,
	"method" text NOT NULL,
	"label" text NOT NULL,
	"metadata" jsonb NOT NULL,
	"digest" text NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"validated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_used_at" timestamp with time zone,
	"revoked_at" timestamp with time zone,
	CONSTRAINT "oauth_clients_agency_id_id_key" UNIQUE("agency_id","id"),
	CONSTRAINT "oauth_clients_identity_key" UNIQUE("agency_id","client_id"),
	CONSTRAINT "oauth_clients_profile_key" UNIQUE("agency_id","id","application_id"),
	CONSTRAINT "oauth_clients_identity" CHECK (
      "oauth_clients"."client_id" not in ('cpsdesk-chatgpt', 'cpsdesk-claude') and (
        ("oauth_clients"."method" = 'dcr' and "oauth_clients"."client_id" ~ '^[A-Za-z0-9_-]{1,128}$') or
        ("oauth_clients"."method" = 'cimd' and "oauth_clients"."client_id" = case "oauth_clients"."application_id"
          when 'cpsdesk-chatgpt' then 'https://chatgpt.com/oauth/client.json'
          when 'cpsdesk-claude' then 'https://claude.ai/oauth/mcp-oauth-client-metadata'
          else '' end))),
	CONSTRAINT "oauth_clients_metadata" CHECK (
      "oauth_clients"."label" = 'OAuth client' and "oauth_clients"."digest" ~ '^[0-9a-f]{64}$'
      and "oauth_clients"."application_id" in ('cpsdesk-chatgpt', 'cpsdesk-claude')
      and jsonb_typeof("oauth_clients"."metadata"->'refresh') = 'boolean'
      and "oauth_clients"."metadata" = jsonb_build_object(
        'refresh', "oauth_clients"."metadata"->'refresh',
        'redirectUri', case "oauth_clients"."application_id"
          when 'cpsdesk-chatgpt' then 'https://chatgpt.com/connector_platform_oauth_redirect'
          when 'cpsdesk-claude' then 'https://claude.ai/api/mcp/auth_callback' end)),
	CONSTRAINT "oauth_clients_lifecycle" CHECK (
      "oauth_clients"."status" in ('active', 'suspended', 'revoked')
      and ("oauth_clients"."status" = 'revoked') = ("oauth_clients"."revoked_at" is not null)
      and "oauth_clients"."validated_at" >= "oauth_clients"."created_at"
      and ("oauth_clients"."last_used_at" is null or "oauth_clients"."last_used_at" >= "oauth_clients"."created_at")
      and ("oauth_clients"."revoked_at" is null or "oauth_clients"."revoked_at" >= "oauth_clients"."created_at"))
);
--> statement-breakpoint
ALTER TABLE "oauth_clients" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "oauth_grants" ADD COLUMN "registration_id" uuid;--> statement-breakpoint
ALTER TABLE "oauth_clients" ADD CONSTRAINT "oauth_clients_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "oauth_clients_profile_status" ON "oauth_clients" USING btree ("agency_id","application_id","status");--> statement-breakpoint
CREATE INDEX "oauth_clients_age" ON "oauth_clients" USING btree ("agency_id",coalesce("last_used_at", "created_at"));--> statement-breakpoint
ALTER TABLE "oauth_grants" ADD CONSTRAINT "oauth_grants_registration_fk" FOREIGN KEY ("agency_id","registration_id","application_id") REFERENCES "public"."oauth_clients"("agency_id","id","application_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "oauth_grants_registration_idx" ON "oauth_grants" USING btree ("agency_id","registration_id");--> statement-breakpoint
ALTER TABLE "oauth_grants" ADD CONSTRAINT "oauth_grants_static_only" CHECK ("oauth_grants"."registration_id" is not null or "oauth_grants"."application_id" in ('cpsdesk-chatgpt', 'cpsdesk-claude'));--> statement-breakpoint
CREATE POLICY "tenant_isolation" ON "oauth_clients" AS PERMISSIVE FOR ALL TO public USING ("oauth_clients"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid) WITH CHECK ("oauth_clients"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid);