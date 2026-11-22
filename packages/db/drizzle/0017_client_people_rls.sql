ALTER TABLE "client_staff" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "client_notes" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "user_photos" FORCE ROW LEVEL SECURITY;--> statement-breakpoint

-- Removing a manager leaves the people under them unassigned, not removed.
-- Only reports_to is cleared; agency_id stays as it is. Drizzle can't say
-- SET NULL for one column of a composite key, so it lives here.
ALTER TABLE "users" ADD CONSTRAINT "users_reports_to_fk" FOREIGN KEY ("agency_id", "reports_to")
  REFERENCES "users" ("agency_id", "id") ON DELETE SET NULL ("reports_to");
