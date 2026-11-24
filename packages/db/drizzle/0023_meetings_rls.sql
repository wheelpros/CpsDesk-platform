ALTER TABLE "meetings" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "staff_availability" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "staff_time_off" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "booking_requests" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "booking_request_links" FORCE ROW LEVEL SECURITY;--> statement-breakpoint

-- A host who leaves takes only their name off the meeting, and a removed booking
-- request leaves its meeting standing. Drizzle can't say SET NULL for one column
-- of a composite key, so these live here.
ALTER TABLE "meetings" ADD CONSTRAINT "meetings_host_fk" FOREIGN KEY ("agency_id", "host_user_id")
  REFERENCES "users" ("agency_id", "id") ON DELETE SET NULL ("host_user_id");--> statement-breakpoint
ALTER TABLE "meetings" ADD CONSTRAINT "meetings_booking_request_fk" FOREIGN KEY ("agency_id", "booking_request_id")
  REFERENCES "booking_requests" ("agency_id", "id") ON DELETE SET NULL ("booking_request_id");--> statement-breakpoint
ALTER TABLE "booking_requests" ADD CONSTRAINT "booking_requests_meeting_fk" FOREIGN KEY ("agency_id", "meeting_id")
  REFERENCES "meetings" ("agency_id", "id") ON DELETE SET NULL ("meeting_id");
