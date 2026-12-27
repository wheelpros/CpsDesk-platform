ALTER TABLE "oauth_logins" ADD COLUMN "invited_user_id" uuid;--> statement-breakpoint
ALTER TABLE "oauth_logins" ADD COLUMN "newcomer_email" text;--> statement-breakpoint
ALTER TABLE "oauth_logins" ADD COLUMN "newcomer_name" text;--> statement-breakpoint
ALTER TABLE "oauth_logins" ADD CONSTRAINT "oauth_logins_invited_user_fk" FOREIGN KEY ("agency_id","invited_user_id") REFERENCES "public"."users"("agency_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "oauth_logins" ADD CONSTRAINT "oauth_logins_one_person_check" CHECK ("oauth_logins"."user_id" is null or "oauth_logins"."newcomer_email" is null);