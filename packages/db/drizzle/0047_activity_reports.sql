CREATE TABLE "activity_reports" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"agency_id" uuid NOT NULL,
	"title" text NOT NULL,
	"author_user_id" uuid NOT NULL,
	"created_by" uuid NOT NULL,
	"due_date" date,
	"status" text DEFAULT 'open' NOT NULL,
	"outstanding" text,
	"priorities" text,
	"challenges" text,
	"challenge_priority" text,
	"started_at" timestamp with time zone,
	"sent_at" timestamp with time zone,
	"idempotency_key" text,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "activity_reports_agency_id_id_key" UNIQUE("agency_id","id"),
	CONSTRAINT "activity_reports_title_length" CHECK (char_length("activity_reports"."title") between 1 and 200),
	CONSTRAINT "activity_reports_status_check" CHECK ("activity_reports"."status" in ('open', 'sent', 'returned', 'reviewed')),
	CONSTRAINT "activity_reports_sent_check" CHECK ("activity_reports"."status" = 'open' or "activity_reports"."sent_at" is not null),
	CONSTRAINT "activity_reports_due_check" CHECK (("activity_reports"."created_by" = "activity_reports"."author_user_id") = ("activity_reports"."due_date" is null)),
	CONSTRAINT "activity_reports_outstanding_length" CHECK (char_length("activity_reports"."outstanding") <= 5000),
	CONSTRAINT "activity_reports_priorities_length" CHECK (char_length("activity_reports"."priorities") <= 5000),
	CONSTRAINT "activity_reports_challenges_length" CHECK (char_length("activity_reports"."challenges") <= 5000),
	CONSTRAINT "activity_reports_challenge_priority_check" CHECK ("activity_reports"."challenge_priority" in ('low', 'medium', 'high'))
);
--> statement-breakpoint
ALTER TABLE "activity_reports" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "report_reviewers" (
	"agency_id" uuid NOT NULL,
	"report_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	CONSTRAINT "report_reviewers_agency_id_report_id_user_id_pk" PRIMARY KEY("agency_id","report_id","user_id")
);
--> statement-breakpoint
ALTER TABLE "report_reviewers" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "report_activities" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"agency_id" uuid NOT NULL,
	"report_id" uuid NOT NULL,
	"position" integer NOT NULL,
	"title" text NOT NULL,
	"details" text,
	"status" text DEFAULT 'todo' NOT NULL,
	"outcome" text,
	"added_by_author" boolean DEFAULT false NOT NULL,
	CONSTRAINT "report_activities_agency_id_id_key" UNIQUE("agency_id","id"),
	CONSTRAINT "report_activities_title_length" CHECK (char_length("report_activities"."title") between 1 and 200),
	CONSTRAINT "report_activities_details_length" CHECK (char_length("report_activities"."details") <= 2000),
	CONSTRAINT "report_activities_outcome_length" CHECK (char_length("report_activities"."outcome") <= 5000),
	CONSTRAINT "report_activities_status_check" CHECK ("report_activities"."status" in ('todo', 'in_progress', 'follow_up', 'done'))
);
--> statement-breakpoint
ALTER TABLE "report_activities" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "report_activity_reviews" (
	"agency_id" uuid NOT NULL,
	"review_id" uuid NOT NULL,
	"activity_id" uuid NOT NULL,
	"result" text NOT NULL,
	"feedback" text,
	CONSTRAINT "report_activity_reviews_agency_id_review_id_activity_id_pk" PRIMARY KEY("agency_id","review_id","activity_id"),
	CONSTRAINT "report_activity_reviews_result_check" CHECK ("report_activity_reviews"."result" in ('approved', 'changes')),
	CONSTRAINT "report_activity_reviews_feedback_check" CHECK (char_length("report_activity_reviews"."feedback") <= 2000
        and ("report_activity_reviews"."result" = 'approved' or char_length(coalesce("report_activity_reviews"."feedback", '')) > 0))
);
--> statement-breakpoint
ALTER TABLE "report_activity_reviews" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "report_reviews" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"agency_id" uuid NOT NULL,
	"report_id" uuid NOT NULL,
	"reviewer_user_id" uuid NOT NULL,
	"result" text NOT NULL,
	"note" text,
	"sent_at" timestamp with time zone NOT NULL,
	"reopened_by" uuid,
	"reopened_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "report_reviews_agency_id_id_key" UNIQUE("agency_id","id"),
	CONSTRAINT "report_reviews_result_check" CHECK ("report_reviews"."result" in ('approved', 'changes')),
	CONSTRAINT "report_reviews_note_length" CHECK (char_length("report_reviews"."note") <= 2000),
	CONSTRAINT "report_reviews_reopened_check" CHECK (("report_reviews"."reopened_by" is null) = ("report_reviews"."reopened_at" is null))
);
--> statement-breakpoint
ALTER TABLE "report_reviews" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "report_files" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"agency_id" uuid NOT NULL,
	"report_id" uuid NOT NULL,
	"name" text NOT NULL,
	"content_type" text NOT NULL,
	"size_bytes" bigint NOT NULL,
	"sha256" text NOT NULL,
	"storage_key" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "report_files_agency_id_id_key" UNIQUE("agency_id","id"),
	CONSTRAINT "report_files_name_length" CHECK (char_length("report_files"."name") between 1 and 255),
	CONSTRAINT "report_files_size_check" CHECK ("report_files"."size_bytes" between 1 and 8388608)
);
--> statement-breakpoint
ALTER TABLE "report_files" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "report_templates" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"agency_id" uuid NOT NULL,
	"name" text NOT NULL,
	"activities" jsonb NOT NULL,
	"created_by" uuid NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "report_templates_agency_id_id_key" UNIQUE("agency_id","id"),
	CONSTRAINT "report_templates_name_length" CHECK (char_length("report_templates"."name") between 1 and 200),
	CONSTRAINT "report_templates_activities_check" CHECK (jsonb_typeof("report_templates"."activities") = 'array' and jsonb_array_length("report_templates"."activities") between 1 and 30)
);
--> statement-breakpoint
ALTER TABLE "report_templates" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "activity_reports" ADD CONSTRAINT "activity_reports_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "report_reviewers" ADD CONSTRAINT "report_reviewers_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "report_reviewers" ADD CONSTRAINT "report_reviewers_report_fk" FOREIGN KEY ("agency_id","report_id") REFERENCES "public"."activity_reports"("agency_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "report_reviewers" ADD CONSTRAINT "report_reviewers_user_fk" FOREIGN KEY ("agency_id","user_id") REFERENCES "public"."users"("agency_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "report_activities" ADD CONSTRAINT "report_activities_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "report_activities" ADD CONSTRAINT "report_activities_report_fk" FOREIGN KEY ("agency_id","report_id") REFERENCES "public"."activity_reports"("agency_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "report_activity_reviews" ADD CONSTRAINT "report_activity_reviews_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "report_activity_reviews" ADD CONSTRAINT "report_activity_reviews_review_fk" FOREIGN KEY ("agency_id","review_id") REFERENCES "public"."report_reviews"("agency_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "report_activity_reviews" ADD CONSTRAINT "report_activity_reviews_activity_fk" FOREIGN KEY ("agency_id","activity_id") REFERENCES "public"."report_activities"("agency_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "report_reviews" ADD CONSTRAINT "report_reviews_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "report_reviews" ADD CONSTRAINT "report_reviews_report_fk" FOREIGN KEY ("agency_id","report_id") REFERENCES "public"."activity_reports"("agency_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "report_files" ADD CONSTRAINT "report_files_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "report_files" ADD CONSTRAINT "report_files_report_fk" FOREIGN KEY ("agency_id","report_id") REFERENCES "public"."activity_reports"("agency_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "report_templates" ADD CONSTRAINT "report_templates_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "activity_reports_agency_id_idx" ON "activity_reports" USING btree ("agency_id");--> statement-breakpoint
CREATE INDEX "activity_reports_author_idx" ON "activity_reports" USING btree ("agency_id","author_user_id");--> statement-breakpoint
CREATE INDEX "activity_reports_status_idx" ON "activity_reports" USING btree ("agency_id","status");--> statement-breakpoint
CREATE UNIQUE INDEX "activity_reports_idempotency_key" ON "activity_reports" USING btree ("agency_id","created_by","idempotency_key","author_user_id");--> statement-breakpoint
CREATE INDEX "report_reviewers_user_idx" ON "report_reviewers" USING btree ("agency_id","user_id");--> statement-breakpoint
CREATE INDEX "report_activities_agency_id_idx" ON "report_activities" USING btree ("agency_id");--> statement-breakpoint
CREATE INDEX "report_activities_report_idx" ON "report_activities" USING btree ("agency_id","report_id","position");--> statement-breakpoint
CREATE INDEX "report_reviews_agency_id_idx" ON "report_reviews" USING btree ("agency_id");--> statement-breakpoint
CREATE INDEX "report_reviews_report_idx" ON "report_reviews" USING btree ("agency_id","report_id","created_at");--> statement-breakpoint
CREATE INDEX "report_files_agency_id_idx" ON "report_files" USING btree ("agency_id");--> statement-breakpoint
CREATE INDEX "report_files_report_idx" ON "report_files" USING btree ("agency_id","report_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "report_files_storage_key" ON "report_files" USING btree ("storage_key");--> statement-breakpoint
CREATE INDEX "report_templates_agency_id_idx" ON "report_templates" USING btree ("agency_id");--> statement-breakpoint
CREATE POLICY "tenant_isolation" ON "activity_reports" AS PERMISSIVE FOR ALL TO public USING ("activity_reports"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid) WITH CHECK ("activity_reports"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "tenant_isolation" ON "report_reviewers" AS PERMISSIVE FOR ALL TO public USING ("report_reviewers"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid) WITH CHECK ("report_reviewers"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "tenant_isolation" ON "report_activities" AS PERMISSIVE FOR ALL TO public USING ("report_activities"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid) WITH CHECK ("report_activities"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "tenant_isolation" ON "report_activity_reviews" AS PERMISSIVE FOR ALL TO public USING ("report_activity_reviews"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid) WITH CHECK ("report_activity_reviews"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "tenant_isolation" ON "report_reviews" AS PERMISSIVE FOR ALL TO public USING ("report_reviews"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid) WITH CHECK ("report_reviews"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "tenant_isolation" ON "report_files" AS PERMISSIVE FOR ALL TO public USING ("report_files"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid) WITH CHECK ("report_files"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "tenant_isolation" ON "report_templates" AS PERMISSIVE FOR ALL TO public USING ("report_templates"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid) WITH CHECK ("report_templates"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid);