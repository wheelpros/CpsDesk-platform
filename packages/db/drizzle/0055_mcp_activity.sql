CREATE TABLE "mcp_tool_calls" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"agency_id" uuid NOT NULL,
	"actor_id" uuid,
	"actor_name" text,
	"application_id" text,
	"grant_hash" text,
	"operation" text NOT NULL,
	"outcome" text NOT NULL,
	"duration_ms" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "mcp_calls_agency_id_id_key" UNIQUE("agency_id","id")
);
--> statement-breakpoint
ALTER TABLE "mcp_tool_calls" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "mcp_tool_calls" ADD CONSTRAINT "mcp_tool_calls_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "mcp_calls_timeline" ON "mcp_tool_calls" USING btree ("agency_id","created_at","id");--> statement-breakpoint
CREATE INDEX "mcp_calls_grant" ON "mcp_tool_calls" USING btree ("agency_id","grant_hash","outcome","created_at");--> statement-breakpoint
CREATE INDEX "mcp_calls_actor" ON "mcp_tool_calls" USING btree ("agency_id","actor_id","created_at");--> statement-breakpoint
CREATE POLICY "tenant_isolation" ON "mcp_tool_calls" AS PERMISSIVE FOR ALL TO public USING ("mcp_tool_calls"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid) WITH CHECK ("mcp_tool_calls"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid);