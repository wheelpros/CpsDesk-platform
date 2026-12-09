CREATE TABLE "inquiries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"agency_id" uuid NOT NULL,
	"owner_user_id" uuid NOT NULL,
	"title" text NOT NULL,
	"intro" text,
	"thank_you" text,
	"slug" text NOT NULL,
	"reference" text,
	"status" text DEFAULT 'open' NOT NULL,
	"closes_on" date,
	"email_rule" text DEFAULT 'required' NOT NULL,
	"phone_rule" text DEFAULT 'optional' NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "inquiries_agency_id_id_key" UNIQUE("agency_id","id"),
	CONSTRAINT "inquiries_slug_key" UNIQUE("agency_id","slug"),
	CONSTRAINT "inquiries_title_length" CHECK (char_length("inquiries"."title") between 1 and 200),
	CONSTRAINT "inquiries_intro_length" CHECK (char_length("inquiries"."intro") <= 2000),
	CONSTRAINT "inquiries_thank_you_length" CHECK (char_length("inquiries"."thank_you") <= 1000),
	CONSTRAINT "inquiries_reference_length" CHECK (char_length("inquiries"."reference") <= 60),
	CONSTRAINT "inquiries_slug_check" CHECK (char_length("inquiries"."slug") <= 60 and "inquiries"."slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
	CONSTRAINT "inquiries_status_check" CHECK ("inquiries"."status" in ('open', 'closed')),
	CONSTRAINT "inquiries_contact_check" CHECK ("inquiries"."email_rule" in ('required', 'optional', 'off')
        and "inquiries"."phone_rule" in ('required', 'optional', 'off')
        and not ("inquiries"."email_rule" = 'off' and "inquiries"."phone_rule" = 'off'))
);
--> statement-breakpoint
ALTER TABLE "inquiries" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "inquiry_questions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"agency_id" uuid NOT NULL,
	"inquiry_id" uuid NOT NULL,
	"position" integer NOT NULL,
	"type" text NOT NULL,
	"prompt" text NOT NULL,
	"required" boolean DEFAULT true NOT NULL,
	"options" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"single" boolean DEFAULT false NOT NULL,
	CONSTRAINT "inquiry_questions_agency_id_id_key" UNIQUE("agency_id","id"),
	CONSTRAINT "inquiry_questions_prompt_length" CHECK (char_length("inquiry_questions"."prompt") between 1 and 500),
	CONSTRAINT "inquiry_questions_type_check" CHECK ("inquiry_questions"."type" in ('text', 'paragraph', 'checklist')),
	CONSTRAINT "inquiry_questions_options_check" CHECK (("inquiry_questions"."type" = 'checklist') = (jsonb_array_length("inquiry_questions"."options") > 0)),
	CONSTRAINT "inquiry_questions_single_check" CHECK (not "inquiry_questions"."single" or "inquiry_questions"."type" = 'checklist')
);
--> statement-breakpoint
ALTER TABLE "inquiry_questions" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "inquiry_leads" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"agency_id" uuid NOT NULL,
	"inquiry_id" uuid NOT NULL,
	"name" text NOT NULL,
	"email" text,
	"phone" text,
	"status" text DEFAULT 'new' NOT NULL,
	"status_since" timestamp with time zone DEFAULT now() NOT NULL,
	"client_account_id" uuid,
	"source" text DEFAULT 'web' NOT NULL,
	"submitted_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "inquiry_leads_agency_id_id_key" UNIQUE("agency_id","id"),
	CONSTRAINT "inquiry_leads_name_length" CHECK (char_length("inquiry_leads"."name") between 1 and 120),
	CONSTRAINT "inquiry_leads_email_length" CHECK (char_length("inquiry_leads"."email") <= 254),
	CONSTRAINT "inquiry_leads_phone_length" CHECK (char_length("inquiry_leads"."phone") <= 40),
	CONSTRAINT "inquiry_leads_status_check" CHECK ("inquiry_leads"."status" in ('new', 'contacted', 'client', 'archived')),
	CONSTRAINT "inquiry_leads_source_check" CHECK ("inquiry_leads"."source" in ('web', 'ai'))
);
--> statement-breakpoint
ALTER TABLE "inquiry_leads" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "inquiry_lead_answers" (
	"agency_id" uuid NOT NULL,
	"lead_id" uuid NOT NULL,
	"position" integer NOT NULL,
	"question_id" uuid,
	"prompt" text NOT NULL,
	"text" text,
	"choices" jsonb,
	CONSTRAINT "inquiry_lead_answers_agency_id_lead_id_position_pk" PRIMARY KEY("agency_id","lead_id","position"),
	CONSTRAINT "inquiry_lead_answers_one_kind" CHECK (("inquiry_lead_answers"."text" is null) <> ("inquiry_lead_answers"."choices" is null)),
	CONSTRAINT "inquiry_lead_answers_text_length" CHECK (char_length("inquiry_lead_answers"."text") <= 2000)
);
--> statement-breakpoint
ALTER TABLE "inquiry_lead_answers" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "inquiry_lead_notes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"agency_id" uuid NOT NULL,
	"lead_id" uuid NOT NULL,
	"author_user_id" uuid NOT NULL,
	"author_name" text NOT NULL,
	"body" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "inquiry_lead_notes_agency_id_id_key" UNIQUE("agency_id","id"),
	CONSTRAINT "inquiry_lead_notes_body_length" CHECK (char_length("inquiry_lead_notes"."body") between 1 and 2000)
);
--> statement-breakpoint
ALTER TABLE "inquiry_lead_notes" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "inquiries" ADD CONSTRAINT "inquiries_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "inquiries" ADD CONSTRAINT "inquiries_owner_fk" FOREIGN KEY ("agency_id","owner_user_id") REFERENCES "public"."users"("agency_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "inquiry_questions" ADD CONSTRAINT "inquiry_questions_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "inquiry_questions" ADD CONSTRAINT "inquiry_questions_inquiry_fk" FOREIGN KEY ("agency_id","inquiry_id") REFERENCES "public"."inquiries"("agency_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "inquiry_leads" ADD CONSTRAINT "inquiry_leads_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "inquiry_leads" ADD CONSTRAINT "inquiry_leads_inquiry_fk" FOREIGN KEY ("agency_id","inquiry_id") REFERENCES "public"."inquiries"("agency_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "inquiry_lead_answers" ADD CONSTRAINT "inquiry_lead_answers_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "inquiry_lead_answers" ADD CONSTRAINT "inquiry_lead_answers_lead_fk" FOREIGN KEY ("agency_id","lead_id") REFERENCES "public"."inquiry_leads"("agency_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "inquiry_lead_notes" ADD CONSTRAINT "inquiry_lead_notes_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "inquiry_lead_notes" ADD CONSTRAINT "inquiry_lead_notes_lead_fk" FOREIGN KEY ("agency_id","lead_id") REFERENCES "public"."inquiry_leads"("agency_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "inquiries_agency_id_idx" ON "inquiries" USING btree ("agency_id");--> statement-breakpoint
CREATE INDEX "inquiries_owner_idx" ON "inquiries" USING btree ("agency_id","owner_user_id");--> statement-breakpoint
CREATE INDEX "inquiry_questions_agency_id_idx" ON "inquiry_questions" USING btree ("agency_id");--> statement-breakpoint
CREATE INDEX "inquiry_questions_inquiry_idx" ON "inquiry_questions" USING btree ("agency_id","inquiry_id","position");--> statement-breakpoint
CREATE INDEX "inquiry_leads_agency_id_idx" ON "inquiry_leads" USING btree ("agency_id");--> statement-breakpoint
CREATE INDEX "inquiry_leads_status_idx" ON "inquiry_leads" USING btree ("agency_id","status","submitted_at");--> statement-breakpoint
CREATE INDEX "inquiry_leads_inquiry_idx" ON "inquiry_leads" USING btree ("agency_id","inquiry_id","submitted_at");--> statement-breakpoint
CREATE INDEX "inquiry_lead_notes_agency_id_idx" ON "inquiry_lead_notes" USING btree ("agency_id");--> statement-breakpoint
CREATE INDEX "inquiry_lead_notes_lead_idx" ON "inquiry_lead_notes" USING btree ("agency_id","lead_id","created_at");--> statement-breakpoint
CREATE POLICY "tenant_isolation" ON "inquiries" AS PERMISSIVE FOR ALL TO public USING ("inquiries"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid) WITH CHECK ("inquiries"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "tenant_isolation" ON "inquiry_questions" AS PERMISSIVE FOR ALL TO public USING ("inquiry_questions"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid) WITH CHECK ("inquiry_questions"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "tenant_isolation" ON "inquiry_leads" AS PERMISSIVE FOR ALL TO public USING ("inquiry_leads"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid) WITH CHECK ("inquiry_leads"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "tenant_isolation" ON "inquiry_lead_answers" AS PERMISSIVE FOR ALL TO public USING ("inquiry_lead_answers"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid) WITH CHECK ("inquiry_lead_answers"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "tenant_isolation" ON "inquiry_lead_notes" AS PERMISSIVE FOR ALL TO public USING ("inquiry_lead_notes"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid) WITH CHECK ("inquiry_lead_notes"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid);