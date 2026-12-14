ALTER TABLE "content_teammates" ADD COLUMN "assignment_note" text;--> statement-breakpoint
ALTER TABLE "content_teammates" ADD COLUMN "require_estimate" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "content_teammates" ADD COLUMN "estimate_minutes" integer;--> statement-breakpoint
ALTER TABLE "inquiry_leads" ADD COLUMN "read_by" uuid[] DEFAULT '{}' NOT NULL;