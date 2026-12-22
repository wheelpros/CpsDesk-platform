ALTER TABLE "content_approval_rounds" ADD COLUMN "asked_user_id" uuid;--> statement-breakpoint
ALTER TABLE "content_approval_rounds" ADD CONSTRAINT "content_approval_rounds_asked_user_fk"
  FOREIGN KEY ("agency_id", "asked_user_id")
  REFERENCES "users" ("agency_id", "id")
  ON DELETE SET NULL ("asked_user_id");
