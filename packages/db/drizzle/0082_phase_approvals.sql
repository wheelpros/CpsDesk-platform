CREATE TABLE "phase_approval_rounds" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"agency_id" uuid NOT NULL,
	"phase_id" uuid NOT NULL,
	"asked_by" uuid,
	"asked_user_id" uuid,
	"note" text,
	"phase_version" integer NOT NULL,
	"snapshot" jsonb NOT NULL,
	"asked_at" timestamp with time zone DEFAULT now() NOT NULL,
	"outcome" text,
	"answered_by" uuid,
	"comment" text,
	"answered_at" timestamp with time zone,
	CONSTRAINT "phase_approval_rounds_agency_id_id_key" UNIQUE("agency_id","id"),
	CONSTRAINT "phase_approval_rounds_note_length" CHECK (char_length("phase_approval_rounds"."note") <= 2000),
	CONSTRAINT "phase_approval_rounds_comment_length" CHECK (char_length("phase_approval_rounds"."comment") <= 2000),
	CONSTRAINT "phase_approval_rounds_outcome_check" CHECK ("phase_approval_rounds"."outcome" in ('approved', 'changes_requested', 'withdrawn')),
	CONSTRAINT "phase_approval_rounds_changes_need_comment" CHECK ("phase_approval_rounds"."outcome" is distinct from 'changes_requested' or char_length("phase_approval_rounds"."comment") > 0)
);
--> statement-breakpoint
ALTER TABLE "phase_approval_rounds" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "project_phases" ADD COLUMN "approval" text;--> statement-breakpoint
ALTER TABLE "project_phases" ADD COLUMN "approval_before" text;--> statement-breakpoint
ALTER TABLE "phase_approval_rounds" ADD CONSTRAINT "phase_approval_rounds_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "phase_approval_rounds" ADD CONSTRAINT "phase_approval_rounds_phase_fk" FOREIGN KEY ("agency_id","phase_id") REFERENCES "public"."project_phases"("agency_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "phase_approval_rounds_agency_id_idx" ON "phase_approval_rounds" USING btree ("agency_id");--> statement-breakpoint
CREATE INDEX "phase_approval_rounds_phase_idx" ON "phase_approval_rounds" USING btree ("agency_id","phase_id","asked_at");--> statement-breakpoint
CREATE UNIQUE INDEX "phase_approval_rounds_one_open" ON "phase_approval_rounds" USING btree ("agency_id","phase_id") WHERE "phase_approval_rounds"."outcome" is null;--> statement-breakpoint
ALTER TABLE "project_phases" ADD CONSTRAINT "project_phases_approval_check" CHECK ("project_phases"."approval" in ('pending', 'approved', 'changes_requested', 'edited'));--> statement-breakpoint
CREATE POLICY "tenant_isolation" ON "phase_approval_rounds" AS PERMISSIVE FOR ALL TO public USING ("phase_approval_rounds"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid) WITH CHECK ("phase_approval_rounds"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid);--> statement-breakpoint
ALTER TABLE "phase_approval_rounds" ADD CONSTRAINT "phase_approval_rounds_asked_user_fk"
  FOREIGN KEY ("agency_id", "asked_user_id")
  REFERENCES "users" ("agency_id", "id")
  ON DELETE SET NULL ("asked_user_id");--> statement-breakpoint
ALTER TABLE "phase_approval_rounds" FORCE ROW LEVEL SECURITY;
