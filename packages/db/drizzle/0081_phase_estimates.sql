ALTER TABLE "phase_assignments" ADD COLUMN "require_estimate" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "phase_assignments" ADD COLUMN "estimate_minutes" integer;--> statement-breakpoint
ALTER TABLE "phase_assignments" ADD CONSTRAINT "phase_assignments_estimate_positive" CHECK ("phase_assignments"."estimate_minutes" is null or "phase_assignments"."estimate_minutes" > 0);