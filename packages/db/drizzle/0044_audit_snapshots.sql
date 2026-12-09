ALTER TABLE "audit_events" ADD COLUMN "actor_name" text;--> statement-breakpoint
ALTER TABLE "audit_events" ADD COLUMN "actor_role" text;--> statement-breakpoint
ALTER TABLE "audit_events" ADD COLUMN "actor_company" text;--> statement-breakpoint
ALTER TABLE "audit_events" ADD COLUMN "target_label" text;--> statement-breakpoint
ALTER TABLE "audit_events" ADD COLUMN "client_account_id" uuid;--> statement-breakpoint
CREATE INDEX "audit_events_agency_actor_idx" ON "audit_events" USING btree ("agency_id","actor_user_id","created_at" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "audit_events_agency_client_idx" ON "audit_events" USING btree ("agency_id","client_account_id","created_at" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "audit_events_agency_action_idx" ON "audit_events" USING btree ("agency_id","action","created_at" DESC NULLS LAST);