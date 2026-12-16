ALTER TABLE "users" ADD COLUMN "job_title" text;--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_job_title_check" CHECK ("users"."job_title" is null or "users"."kind" = 'client');--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_job_title_length" CHECK (char_length("users"."job_title") between 1 and 100);