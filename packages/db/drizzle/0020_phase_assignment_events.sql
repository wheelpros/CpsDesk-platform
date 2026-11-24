CREATE TABLE "phase_assignment_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"agency_id" uuid NOT NULL,
	"phase_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"status" text NOT NULL,
	"changed_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "phase_assignment_events_agency_id_id_key" UNIQUE("agency_id","id"),
	CONSTRAINT "phase_assignment_events_status_check" CHECK ("phase_assignment_events"."status" in ('todo', 'in_progress', 'done'))
);
--> statement-breakpoint
ALTER TABLE "phase_assignment_events" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "phase_assignment_events" ADD CONSTRAINT "phase_assignment_events_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "phase_assignment_events" ADD CONSTRAINT "phase_assignment_events_phase_fk" FOREIGN KEY ("agency_id","phase_id") REFERENCES "public"."project_phases"("agency_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "phase_assignment_events_agency_id_idx" ON "phase_assignment_events" USING btree ("agency_id");--> statement-breakpoint
CREATE INDEX "phase_assignment_events_phase_idx" ON "phase_assignment_events" USING btree ("agency_id","phase_id","changed_at");--> statement-breakpoint
CREATE POLICY "tenant_isolation" ON "phase_assignment_events" AS PERMISSIVE FOR ALL TO public USING ("phase_assignment_events"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid) WITH CHECK ("phase_assignment_events"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid);