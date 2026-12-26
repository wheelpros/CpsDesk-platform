ALTER TABLE "project_phases" ADD COLUMN "last_save_key" text;--> statement-breakpoint
ALTER TABLE "phase_approval_rounds" ADD COLUMN "revision" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "phase_approval_rounds" ADD COLUMN "revised_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "content_posts" ADD COLUMN "last_save_key" text;--> statement-breakpoint
ALTER TABLE "content_approval_rounds" ADD COLUMN "revision" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "content_approval_rounds" ADD COLUMN "revised_at" timestamp with time zone;