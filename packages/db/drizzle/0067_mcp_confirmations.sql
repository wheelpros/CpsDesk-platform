CREATE TABLE "mcp_confirmations" (
	"id" uuid PRIMARY KEY NOT NULL,
	"agency_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"grant_hash" text NOT NULL,
	"operation" text NOT NULL,
	"code_hash" text NOT NULL,
	"summary_hash" text NOT NULL,
	"details" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"claimed_at" timestamp with time zone,
	"result" jsonb,
	CONSTRAINT "mcp_confirmations_agency_id_id_key" UNIQUE("agency_id","id"),
	CONSTRAINT "mcp_confirmations_code" UNIQUE("agency_id","code_hash"),
	CONSTRAINT "mcp_confirmations_state" CHECK (("mcp_confirmations"."claimed_at" is null and "mcp_confirmations"."details" is not null and "mcp_confirmations"."result" is null) or ("mcp_confirmations"."claimed_at" is not null and "mcp_confirmations"."details" is null)),
	CONSTRAINT "mcp_confirmations_expiry_check" CHECK ("mcp_confirmations"."expires_at" > "mcp_confirmations"."created_at" and "mcp_confirmations"."expires_at" <= "mcp_confirmations"."created_at" + interval '15 minutes')
);
--> statement-breakpoint
ALTER TABLE "mcp_confirmations" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "mcp_tool_calls" ADD COLUMN "confirmation_id" uuid;--> statement-breakpoint
ALTER TABLE "mcp_confirmations" ADD CONSTRAINT "mcp_confirmations_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mcp_confirmations" ADD CONSTRAINT "mcp_confirmations_person_fk" FOREIGN KEY ("agency_id","user_id") REFERENCES "public"."users"("agency_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mcp_confirmations" ADD CONSTRAINT "mcp_confirmations_grant_fk" FOREIGN KEY ("agency_id","grant_hash") REFERENCES "public"."oauth_grants"("agency_id","provider_hash") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "mcp_confirmations_expiry" ON "mcp_confirmations" USING btree ("agency_id","expires_at");--> statement-breakpoint
CREATE INDEX "mcp_confirmations_grant" ON "mcp_confirmations" USING btree ("agency_id","grant_hash");--> statement-breakpoint
CREATE INDEX "mcp_confirmations_user" ON "mcp_confirmations" USING btree ("agency_id","user_id");--> statement-breakpoint
CREATE POLICY "tenant_isolation" ON "mcp_confirmations" AS PERMISSIVE FOR ALL TO public USING ("mcp_confirmations"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid) WITH CHECK ("mcp_confirmations"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid);