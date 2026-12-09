ALTER TABLE "notifications" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "notification_preferences" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "notification_settings" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "announcements" FORCE ROW LEVEL SECURITY;--> statement-breakpoint

-- Drizzle can't say SET NULL for one column of a composite key: an
-- announcement keeps the sender's name when their account is deleted.
ALTER TABLE "announcements" ADD CONSTRAINT "announcements_sender_fk" FOREIGN KEY ("agency_id", "sent_by_user_id")
  REFERENCES "users" ("agency_id", "id") ON DELETE SET NULL ("sent_by_user_id");
