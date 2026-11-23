-- Each existing assignment starts its history with the status it has now, from when it
-- was last set. The owner reads every agency's assignments only while RLS isn't forced
-- on either table, so the backfill runs first and both are forced again straight after.
ALTER TABLE "phase_assignments" NO FORCE ROW LEVEL SECURITY;--> statement-breakpoint
INSERT INTO "phase_assignment_events" ("agency_id", "phase_id", "user_id", "status", "changed_at")
  SELECT "agency_id", "phase_id", "user_id", "status", "updated_at" FROM "phase_assignments";--> statement-breakpoint
ALTER TABLE "phase_assignments" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "phase_assignment_events" FORCE ROW LEVEL SECURITY;
