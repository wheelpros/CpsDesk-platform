CREATE TABLE "form_answer_files" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"agency_id" uuid NOT NULL,
	"form_id" uuid NOT NULL,
	"question_id" uuid NOT NULL,
	"response_id" uuid,
	"uploaded_by_user_id" uuid NOT NULL,
	"name" text NOT NULL,
	"content_type" text NOT NULL,
	"size_bytes" bigint NOT NULL,
	"sha256" text NOT NULL,
	"storage_key" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "form_answer_files_agency_id_id_key" UNIQUE("agency_id","id"),
	CONSTRAINT "form_answer_files_name_length" CHECK (char_length("form_answer_files"."name") between 1 and 255),
	CONSTRAINT "form_answer_files_size_check" CHECK ("form_answer_files"."size_bytes" between 1 and 5242880)
);
--> statement-breakpoint
ALTER TABLE "form_answer_files" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "form_answers" (
	"agency_id" uuid NOT NULL,
	"response_id" uuid NOT NULL,
	"question_id" uuid NOT NULL,
	"text" text,
	"choices" jsonb,
	CONSTRAINT "form_answers_agency_id_response_id_question_id_pk" PRIMARY KEY("agency_id","response_id","question_id"),
	CONSTRAINT "form_answers_one_kind" CHECK (("form_answers"."text" is null) <> ("form_answers"."choices" is null)),
	CONSTRAINT "form_answers_text_length" CHECK (char_length("form_answers"."text") <= 10000)
);
--> statement-breakpoint
ALTER TABLE "form_answers" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "form_drafts" (
	"agency_id" uuid NOT NULL,
	"form_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"answers" jsonb NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "form_drafts_agency_id_form_id_user_id_pk" PRIMARY KEY("agency_id","form_id","user_id")
);
--> statement-breakpoint
ALTER TABLE "form_drafts" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "form_questions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"agency_id" uuid NOT NULL,
	"form_id" uuid NOT NULL,
	"section_id" uuid,
	"position" integer NOT NULL,
	"type" text NOT NULL,
	"prompt" text NOT NULL,
	"required" boolean DEFAULT true NOT NULL,
	"options" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"single" boolean DEFAULT false NOT NULL,
	CONSTRAINT "form_questions_agency_id_id_key" UNIQUE("agency_id","id"),
	CONSTRAINT "form_questions_prompt_length" CHECK (char_length("form_questions"."prompt") between 1 and 500),
	CONSTRAINT "form_questions_type_check" CHECK ("form_questions"."type" in ('text', 'paragraph', 'file', 'checklist')),
	CONSTRAINT "form_questions_options_check" CHECK (("form_questions"."type" = 'checklist') = (jsonb_array_length("form_questions"."options") > 0)),
	CONSTRAINT "form_questions_single_check" CHECK (not "form_questions"."single" or "form_questions"."type" = 'checklist')
);
--> statement-breakpoint
ALTER TABLE "form_questions" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "form_responses" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"agency_id" uuid NOT NULL,
	"form_id" uuid NOT NULL,
	"submitted_by_user_id" uuid NOT NULL,
	"submitted_by_name" text NOT NULL,
	"submitted_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "form_responses_agency_id_id_key" UNIQUE("agency_id","id")
);
--> statement-breakpoint
ALTER TABLE "form_responses" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "form_sections" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"agency_id" uuid NOT NULL,
	"form_id" uuid NOT NULL,
	"position" integer NOT NULL,
	"title" text NOT NULL,
	CONSTRAINT "form_sections_agency_id_id_key" UNIQUE("agency_id","id"),
	CONSTRAINT "form_sections_title_length" CHECK (char_length("form_sections"."title") between 1 and 150)
);
--> statement-breakpoint
ALTER TABLE "form_sections" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "forms" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"agency_id" uuid NOT NULL,
	"client_account_id" uuid NOT NULL,
	"author_user_id" uuid NOT NULL,
	"title" text NOT NULL,
	"description" text,
	"status" text NOT NULL,
	"review_note" text,
	"version" integer DEFAULT 1 NOT NULL,
	"released_at" timestamp with time zone,
	"status_since" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "forms_agency_id_id_key" UNIQUE("agency_id","id"),
	CONSTRAINT "forms_title_length" CHECK (char_length("forms"."title") between 1 and 200),
	CONSTRAINT "forms_description_length" CHECK (char_length("forms"."description") <= 2000),
	CONSTRAINT "forms_review_note_length" CHECK (char_length("forms"."review_note") <= 1000),
	CONSTRAINT "forms_status_check" CHECK ("forms"."status" in ('review', 'returned', 'with_client', 'completed', 'withdrawn')),
	CONSTRAINT "forms_released_check" CHECK ("forms"."status" not in ('with_client', 'completed') or "forms"."released_at" is not null)
);
--> statement-breakpoint
ALTER TABLE "forms" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "form_answer_files" ADD CONSTRAINT "form_answer_files_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "form_answer_files" ADD CONSTRAINT "form_answer_files_form_fk" FOREIGN KEY ("agency_id","form_id") REFERENCES "public"."forms"("agency_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "form_answer_files" ADD CONSTRAINT "form_answer_files_question_fk" FOREIGN KEY ("agency_id","question_id") REFERENCES "public"."form_questions"("agency_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "form_answer_files" ADD CONSTRAINT "form_answer_files_response_fk" FOREIGN KEY ("agency_id","response_id") REFERENCES "public"."form_responses"("agency_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "form_answers" ADD CONSTRAINT "form_answers_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "form_answers" ADD CONSTRAINT "form_answers_response_fk" FOREIGN KEY ("agency_id","response_id") REFERENCES "public"."form_responses"("agency_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "form_answers" ADD CONSTRAINT "form_answers_question_fk" FOREIGN KEY ("agency_id","question_id") REFERENCES "public"."form_questions"("agency_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "form_drafts" ADD CONSTRAINT "form_drafts_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "form_drafts" ADD CONSTRAINT "form_drafts_form_fk" FOREIGN KEY ("agency_id","form_id") REFERENCES "public"."forms"("agency_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "form_drafts" ADD CONSTRAINT "form_drafts_user_fk" FOREIGN KEY ("agency_id","user_id") REFERENCES "public"."users"("agency_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "form_questions" ADD CONSTRAINT "form_questions_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "form_questions" ADD CONSTRAINT "form_questions_form_fk" FOREIGN KEY ("agency_id","form_id") REFERENCES "public"."forms"("agency_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "form_questions" ADD CONSTRAINT "form_questions_section_fk" FOREIGN KEY ("agency_id","section_id") REFERENCES "public"."form_sections"("agency_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "form_responses" ADD CONSTRAINT "form_responses_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "form_responses" ADD CONSTRAINT "form_responses_form_fk" FOREIGN KEY ("agency_id","form_id") REFERENCES "public"."forms"("agency_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "form_sections" ADD CONSTRAINT "form_sections_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "form_sections" ADD CONSTRAINT "form_sections_form_fk" FOREIGN KEY ("agency_id","form_id") REFERENCES "public"."forms"("agency_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "forms" ADD CONSTRAINT "forms_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "forms" ADD CONSTRAINT "forms_client_fk" FOREIGN KEY ("agency_id","client_account_id") REFERENCES "public"."client_accounts"("agency_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "forms" ADD CONSTRAINT "forms_author_fk" FOREIGN KEY ("agency_id","author_user_id") REFERENCES "public"."users"("agency_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "form_answer_files_agency_id_idx" ON "form_answer_files" USING btree ("agency_id");--> statement-breakpoint
CREATE INDEX "form_answer_files_form_idx" ON "form_answer_files" USING btree ("agency_id","form_id");--> statement-breakpoint
CREATE UNIQUE INDEX "form_answer_files_storage_key" ON "form_answer_files" USING btree ("storage_key");--> statement-breakpoint
CREATE UNIQUE INDEX "form_answer_files_sent_key" ON "form_answer_files" USING btree ("agency_id","response_id","question_id") WHERE "form_answer_files"."response_id" is not null;--> statement-breakpoint
CREATE UNIQUE INDEX "form_answer_files_waiting_key" ON "form_answer_files" USING btree ("agency_id","question_id","uploaded_by_user_id") WHERE "form_answer_files"."response_id" is null;--> statement-breakpoint
CREATE INDEX "form_drafts_user_idx" ON "form_drafts" USING btree ("agency_id","user_id");--> statement-breakpoint
CREATE INDEX "form_questions_agency_id_idx" ON "form_questions" USING btree ("agency_id");--> statement-breakpoint
CREATE INDEX "form_questions_form_idx" ON "form_questions" USING btree ("agency_id","form_id","position");--> statement-breakpoint
CREATE INDEX "form_responses_agency_id_idx" ON "form_responses" USING btree ("agency_id");--> statement-breakpoint
CREATE UNIQUE INDEX "form_responses_form_key" ON "form_responses" USING btree ("agency_id","form_id");--> statement-breakpoint
CREATE INDEX "form_sections_agency_id_idx" ON "form_sections" USING btree ("agency_id");--> statement-breakpoint
CREATE INDEX "form_sections_form_idx" ON "form_sections" USING btree ("agency_id","form_id","position");--> statement-breakpoint
CREATE INDEX "forms_agency_id_idx" ON "forms" USING btree ("agency_id");--> statement-breakpoint
CREATE INDEX "forms_status_idx" ON "forms" USING btree ("agency_id","status","status_since");--> statement-breakpoint
CREATE INDEX "forms_author_idx" ON "forms" USING btree ("agency_id","author_user_id");--> statement-breakpoint
CREATE INDEX "forms_client_idx" ON "forms" USING btree ("agency_id","client_account_id","status");--> statement-breakpoint
CREATE POLICY "tenant_isolation" ON "form_answer_files" AS PERMISSIVE FOR ALL TO public USING ("form_answer_files"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid) WITH CHECK ("form_answer_files"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "tenant_isolation" ON "form_answers" AS PERMISSIVE FOR ALL TO public USING ("form_answers"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid) WITH CHECK ("form_answers"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "tenant_isolation" ON "form_drafts" AS PERMISSIVE FOR ALL TO public USING ("form_drafts"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid) WITH CHECK ("form_drafts"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "tenant_isolation" ON "form_questions" AS PERMISSIVE FOR ALL TO public USING ("form_questions"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid) WITH CHECK ("form_questions"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "tenant_isolation" ON "form_responses" AS PERMISSIVE FOR ALL TO public USING ("form_responses"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid) WITH CHECK ("form_responses"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "tenant_isolation" ON "form_sections" AS PERMISSIVE FOR ALL TO public USING ("form_sections"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid) WITH CHECK ("form_sections"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "tenant_isolation" ON "forms" AS PERMISSIVE FOR ALL TO public USING ("forms"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid) WITH CHECK ("forms"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid);