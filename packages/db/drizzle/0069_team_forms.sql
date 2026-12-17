CREATE TABLE "team_form_answers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"agency_id" uuid NOT NULL,
	"form_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"question_id" uuid NOT NULL,
	"text" text,
	"choices" jsonb,
	"storage_key" text,
	"name" text,
	"size_bytes" integer,
	"content_type" text,
	"sha256" text,
	CONSTRAINT "team_form_answers_agency_id_id_unique" UNIQUE("agency_id","id"),
	CONSTRAINT "team_form_answers_agency_id_form_id_user_id_question_id_unique" UNIQUE("agency_id","form_id","user_id","question_id"),
	CONSTRAINT "team_answer_kind" CHECK (num_nonnulls("team_form_answers"."text","team_form_answers"."choices","team_form_answers"."storage_key") = 1),
	CONSTRAINT "team_answer_file" CHECK ("team_form_answers"."storage_key" is null or ("team_form_answers"."size_bytes" is not null and "team_form_answers"."size_bytes" between 1 and 5242880 and "team_form_answers"."name" is not null))
);
--> statement-breakpoint
ALTER TABLE "team_form_answers" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "team_forms" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"agency_id" uuid NOT NULL,
	"sender_id" uuid NOT NULL,
	"title" text NOT NULL,
	"description" text,
	"due_date" date,
	"closed" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "team_forms_agency_id_id_unique" UNIQUE("agency_id","id"),
	CONSTRAINT "team_form_title" CHECK (char_length("team_forms"."title") between 1 and 200)
);
--> statement-breakpoint
ALTER TABLE "team_forms" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "team_form_questions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"agency_id" uuid NOT NULL,
	"form_id" uuid NOT NULL,
	"position" integer NOT NULL,
	"section" integer NOT NULL,
	"section_title" text,
	"type" text NOT NULL,
	"prompt" text NOT NULL,
	"required" boolean NOT NULL,
	"options" jsonb NOT NULL,
	"single" boolean NOT NULL,
	CONSTRAINT "team_form_questions_agency_id_id_unique" UNIQUE("agency_id","id"),
	CONSTRAINT "team_form_questions_agency_id_form_id_id_unique" UNIQUE("agency_id","form_id","id"),
	CONSTRAINT "team_form_questions_agency_id_form_id_position_unique" UNIQUE("agency_id","form_id","position"),
	CONSTRAINT "team_question_position" CHECK ("team_form_questions"."position" between 0 and 99),
	CONSTRAINT "team_question_type" CHECK ("team_form_questions"."type" in ('text','paragraph','checklist','file'))
);
--> statement-breakpoint
ALTER TABLE "team_form_questions" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "team_form_recipients" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"agency_id" uuid NOT NULL,
	"form_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"submitted_at" timestamp with time zone,
	CONSTRAINT "team_form_recipients_agency_id_id_unique" UNIQUE("agency_id","id"),
	CONSTRAINT "team_form_recipients_agency_id_form_id_user_id_unique" UNIQUE("agency_id","form_id","user_id")
);
--> statement-breakpoint
ALTER TABLE "team_form_recipients" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "team_form_answers" ADD CONSTRAINT "team_form_answers_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "team_form_answers" ADD CONSTRAINT "team_answers_recipient_fk" FOREIGN KEY ("agency_id","form_id","user_id") REFERENCES "public"."team_form_recipients"("agency_id","form_id","user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "team_form_answers" ADD CONSTRAINT "team_answers_question_fk" FOREIGN KEY ("agency_id","form_id","question_id") REFERENCES "public"."team_form_questions"("agency_id","form_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "team_forms" ADD CONSTRAINT "team_forms_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "team_forms" ADD CONSTRAINT "team_forms_agency_id_sender_id_users_agency_id_id_fk" FOREIGN KEY ("agency_id","sender_id") REFERENCES "public"."users"("agency_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "team_form_questions" ADD CONSTRAINT "team_form_questions_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "team_form_questions" ADD CONSTRAINT "team_form_questions_agency_id_form_id_team_forms_agency_id_id_fk" FOREIGN KEY ("agency_id","form_id") REFERENCES "public"."team_forms"("agency_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "team_form_recipients" ADD CONSTRAINT "team_form_recipients_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "team_form_recipients" ADD CONSTRAINT "team_form_recipients_agency_id_form_id_team_forms_agency_id_id_fk" FOREIGN KEY ("agency_id","form_id") REFERENCES "public"."team_forms"("agency_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "team_form_recipients" ADD CONSTRAINT "team_form_recipients_agency_id_user_id_users_agency_id_id_fk" FOREIGN KEY ("agency_id","user_id") REFERENCES "public"."users"("agency_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "team_forms_agency_id_created_at_id_index" ON "team_forms" USING btree ("agency_id","created_at","id");--> statement-breakpoint
CREATE INDEX "team_form_recipients_agency_id_user_id_submitted_at_index" ON "team_form_recipients" USING btree ("agency_id","user_id","submitted_at");--> statement-breakpoint
CREATE POLICY "tenant_isolation" ON "team_form_answers" AS PERMISSIVE FOR ALL TO public USING ("team_form_answers"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid) WITH CHECK ("team_form_answers"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "tenant_isolation" ON "team_forms" AS PERMISSIVE FOR ALL TO public USING ("team_forms"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid) WITH CHECK ("team_forms"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "tenant_isolation" ON "team_form_questions" AS PERMISSIVE FOR ALL TO public USING ("team_form_questions"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid) WITH CHECK ("team_form_questions"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "tenant_isolation" ON "team_form_recipients" AS PERMISSIVE FOR ALL TO public USING ("team_form_recipients"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid) WITH CHECK ("team_form_recipients"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid);