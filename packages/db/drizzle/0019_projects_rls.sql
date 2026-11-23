ALTER TABLE "projects" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "project_members" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "project_phases" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "phase_teammates" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "phase_assignments" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "stored_files" FORCE ROW LEVEL SECURITY;--> statement-breakpoint

-- A manager who leaves takes only their name off the project. Drizzle can't say
-- SET NULL for one column of a composite key, so it lives here.
ALTER TABLE "projects" ADD CONSTRAINT "projects_manager_fk" FOREIGN KEY ("agency_id", "manager_user_id")
  REFERENCES "users" ("agency_id", "id") ON DELETE SET NULL ("manager_user_id");
