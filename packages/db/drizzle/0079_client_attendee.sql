ALTER TABLE "meetings" ADD COLUMN "attendee_user_id" uuid;--> statement-breakpoint
ALTER TABLE "booking_requests" ADD COLUMN "attendee_user_id" uuid;--> statement-breakpoint
ALTER TABLE "meetings" ADD CONSTRAINT "meetings_attendee_user_check" CHECK ("meetings"."attendee_user_id" is null or "meetings"."client_account_id" is not null);--> statement-breakpoint
ALTER TABLE "booking_requests" ADD CONSTRAINT "booking_requests_attendee_user_check" CHECK ("booking_requests"."attendee_user_id" is null or "booking_requests"."client_account_id" is not null);--> statement-breakpoint

-- Someone who leaves the client's team hands the meeting back to the account's owner.
ALTER TABLE "meetings" ADD CONSTRAINT "meetings_attendee_user_fk"
  FOREIGN KEY ("agency_id", "client_account_id", "attendee_user_id")
  REFERENCES "users" ("agency_id", "client_account_id", "id")
  ON DELETE SET NULL ("attendee_user_id");--> statement-breakpoint
ALTER TABLE "booking_requests" ADD CONSTRAINT "booking_requests_attendee_user_fk"
  FOREIGN KEY ("agency_id", "client_account_id", "attendee_user_id")
  REFERENCES "users" ("agency_id", "client_account_id", "id")
  ON DELETE SET NULL ("attendee_user_id");
