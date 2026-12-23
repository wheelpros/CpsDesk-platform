ALTER TABLE "announcements" ADD COLUMN "recipient_count" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "announcements" ADD COLUMN "edited_at" timestamp with time zone;--> statement-breakpoint
-- Announcements already sent take their count from the notices that still exist.
-- Forced RLS would hide every row from the owner, so it is lifted for the update only.
ALTER TABLE "announcements" NO FORCE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "notifications" NO FORCE ROW LEVEL SECURITY;--> statement-breakpoint
UPDATE "announcements" a SET "recipient_count" = n."reached"
FROM (
  SELECT "agency_id", "target_id", count(*)::int AS "reached"
  FROM "notifications"
  WHERE "target_type" = 'announcement'
  GROUP BY "agency_id", "target_id"
) n
WHERE n."agency_id" = a."agency_id" AND n."target_id" = a."id";--> statement-breakpoint
ALTER TABLE "notifications" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "announcements" FORCE ROW LEVEL SECURITY;
