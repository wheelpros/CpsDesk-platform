ALTER TABLE "meetings" ALTER COLUMN "starts_at" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "meetings" ALTER COLUMN "duration_minutes" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "meetings" ALTER COLUMN "time_zone" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "meetings" ADD CONSTRAINT "meetings_time_check" CHECK (num_nulls("meetings"."starts_at", "meetings"."duration_minutes", "meetings"."time_zone") = 0
        or (num_nulls("meetings"."starts_at", "meetings"."duration_minutes", "meetings"."time_zone") = 3
          and "meetings"."requested_by" = 'client' and "meetings"."status" <> 'confirmed'));