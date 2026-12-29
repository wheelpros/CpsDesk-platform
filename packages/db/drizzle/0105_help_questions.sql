CREATE TABLE "help_questions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"agency_id" uuid NOT NULL,
	"position" integer NOT NULL,
	"question" text NOT NULL,
	"answer" text NOT NULL,
	"hidden" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "help_questions_agency_id_id_key" UNIQUE("agency_id","id"),
	CONSTRAINT "help_questions_question_length" CHECK (char_length("help_questions"."question") between 1 and 200),
	CONSTRAINT "help_questions_answer_length" CHECK (char_length("help_questions"."answer") between 1 and 40000)
);
--> statement-breakpoint
ALTER TABLE "help_questions" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "help_questions" ADD CONSTRAINT "help_questions_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "help_questions_agency_id_idx" ON "help_questions" USING btree ("agency_id","position");--> statement-breakpoint
CREATE POLICY "tenant_isolation" ON "help_questions" AS PERMISSIVE FOR ALL TO public USING ("help_questions"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid) WITH CHECK ("help_questions"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid);