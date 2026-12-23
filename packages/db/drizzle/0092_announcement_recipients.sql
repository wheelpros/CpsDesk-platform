CREATE TABLE "announcement_recipients" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"agency_id" uuid NOT NULL,
	"announcement_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "announcement_recipients_agency_id_id_key" UNIQUE("agency_id","id"),
	CONSTRAINT "announcement_recipients_person_key" UNIQUE("agency_id","announcement_id","user_id")
);
--> statement-breakpoint
ALTER TABLE "announcement_recipients" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "announcements" ADD COLUMN "everyone" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "announcements" ADD COLUMN "recipients_complete" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "announcements" ADD COLUMN "version" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "announcement_recipients" ADD CONSTRAINT "announcement_recipients_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "announcement_recipients" ADD CONSTRAINT "announcement_recipients_announcement_fk" FOREIGN KEY ("agency_id","announcement_id") REFERENCES "public"."announcements"("agency_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "announcement_recipients" ADD CONSTRAINT "announcement_recipients_user_fk" FOREIGN KEY ("agency_id","user_id") REFERENCES "public"."users"("agency_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "announcement_recipients_user_idx" ON "announcement_recipients" USING btree ("agency_id","user_id");--> statement-breakpoint
CREATE POLICY "tenant_isolation" ON "announcement_recipients" AS PERMISSIVE FOR ALL TO public USING ("announcement_recipients"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid) WITH CHECK ("announcement_recipients"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid);--> statement-breakpoint
-- Announcements already sent are listed from the notices that still exist, which
-- retention starts clearing after 90 days: an older list may have lost people.
-- Forced RLS would hide every row from the owner, so it is lifted for this only.
ALTER TABLE "announcements" NO FORCE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "notifications" NO FORCE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "audit_events" NO FORCE ROW LEVEL SECURITY;--> statement-breakpoint
INSERT INTO "announcement_recipients" ("agency_id", "announcement_id", "user_id", "created_at")
SELECT a."agency_id", a."id", n."user_id", min(n."created_at")
FROM "announcements" a
JOIN "notifications" n ON n."agency_id" = a."agency_id"
  AND n."target_type" = 'announcement' AND n."target_id" = a."id"
GROUP BY a."agency_id", a."id", n."user_id";--> statement-breakpoint
UPDATE "announcements" SET "recipients_complete" = "created_at" > now() - interval '90 days';--> statement-breakpoint
UPDATE "announcements" a SET "everyone" = true
FROM "audit_events" e
WHERE e."agency_id" = a."agency_id" AND e."action" = 'announcement.sent'
  AND e."target_id" = a."id"::text AND e."after" ->> 'everyone' = 'true';--> statement-breakpoint
ALTER TABLE "audit_events" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "notifications" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "announcements" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "announcement_recipients" FORCE ROW LEVEL SECURITY;
