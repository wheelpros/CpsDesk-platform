CREATE TABLE "contracts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"agency_id" uuid NOT NULL,
	"number" integer NOT NULL,
	"client_account_id" uuid NOT NULL,
	"author_user_id" uuid NOT NULL,
	"source" text NOT NULL,
	"type" text NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"title" text NOT NULL,
	"language" text NOT NULL,
	"starts_on" date,
	"ends_on" date,
	"first_party" jsonb NOT NULL,
	"second_party" jsonb NOT NULL,
	"wording" jsonb NOT NULL,
	"file_name" text,
	"file_size_bytes" bigint,
	"file_sha256" text,
	"file_storage_key" text,
	"staff_signer_user_id" uuid,
	"client_signer_user_id" uuid,
	"message" text,
	"changes_note" text,
	"reminder_days" integer,
	"reminded_at" timestamp with time zone,
	"version" integer DEFAULT 1 NOT NULL,
	"released_at" timestamp with time zone,
	"opened_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "contracts_agency_id_id_key" UNIQUE("agency_id","id"),
	CONSTRAINT "contracts_number_key" UNIQUE("agency_id","number"),
	CONSTRAINT "contracts_source_check" CHECK ("contracts"."source" in ('written', 'pdf', 'paper')),
	CONSTRAINT "contracts_type_check" CHECK ("contracts"."type" in ('project', 'service', 'consultancy', 'supply', 'support', 'partnership', 'other')),
	CONSTRAINT "contracts_status_check" CHECK ("contracts"."status" in ('draft', 'waiting', 'changes', 'signed')),
	CONSTRAINT "contracts_title_length" CHECK (char_length("contracts"."title") <= 200),
	CONSTRAINT "contracts_message_length" CHECK (char_length("contracts"."message") <= 1000),
	CONSTRAINT "contracts_changes_note_length" CHECK (char_length("contracts"."changes_note") <= 2000),
	CONSTRAINT "contracts_reminder_days_check" CHECK ("contracts"."reminder_days" between 1 and 365),
	CONSTRAINT "contracts_file_check" CHECK (("contracts"."source" <> 'written') = ("contracts"."file_storage_key" is not null)
        and num_nulls("contracts"."file_name", "contracts"."file_size_bytes", "contracts"."file_sha256", "contracts"."file_storage_key") in (0, 4)),
	CONSTRAINT "contracts_sent_check" CHECK ("contracts"."status" in ('draft', 'changes')
        or ("contracts"."title" <> '' and num_nulls("contracts"."starts_on", "contracts"."ends_on") = 0 and "contracts"."ends_on" > "contracts"."starts_on")),
	CONSTRAINT "contracts_released_check" CHECK ("contracts"."status" not in ('waiting', 'changes') or "contracts"."released_at" is not null)
);
--> statement-breakpoint
ALTER TABLE "contracts" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "contract_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"agency_id" uuid NOT NULL,
	"contract_id" uuid NOT NULL,
	"kind" text NOT NULL,
	"by_name" text NOT NULL,
	"note" text,
	"created_at" timestamp with time zone DEFAULT clock_timestamp() NOT NULL,
	CONSTRAINT "contract_events_agency_id_id_key" UNIQUE("agency_id","id"),
	CONSTRAINT "contract_events_kind_check" CHECK ("contract_events"."kind" in ('created', 'uploaded', 'sent', 'opened', 'changes_requested', 'taken_back', 'signed')),
	CONSTRAINT "contract_events_note_length" CHECK (char_length("contract_events"."note") <= 2000)
);
--> statement-breakpoint
ALTER TABLE "contract_events" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "contract_signatures" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"agency_id" uuid NOT NULL,
	"contract_id" uuid NOT NULL,
	"side" text NOT NULL,
	"signer_user_id" uuid NOT NULL,
	"signer_email" text NOT NULL,
	"full_name" text NOT NULL,
	"job_title" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "contract_signatures_agency_id_id_key" UNIQUE("agency_id","id"),
	CONSTRAINT "contract_signatures_side_key" UNIQUE("agency_id","contract_id","side"),
	CONSTRAINT "contract_signatures_side_check" CHECK ("contract_signatures"."side" in ('agency', 'client')),
	CONSTRAINT "contract_signatures_name_length" CHECK (char_length("contract_signatures"."full_name") between 1 and 150),
	CONSTRAINT "contract_signatures_job_length" CHECK (char_length("contract_signatures"."job_title") <= 150)
);
--> statement-breakpoint
ALTER TABLE "contract_signatures" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "contract_templates" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"agency_id" uuid NOT NULL,
	"name" text NOT NULL,
	"type" text NOT NULL,
	"language" text NOT NULL,
	"wording" jsonb NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "contract_templates_agency_id_id_key" UNIQUE("agency_id","id"),
	CONSTRAINT "contract_templates_name_length" CHECK (char_length("contract_templates"."name") between 1 and 100),
	CONSTRAINT "contract_templates_type_check" CHECK ("contract_templates"."type" in ('project', 'service', 'consultancy', 'supply', 'support', 'partnership', 'other'))
);
--> statement-breakpoint
ALTER TABLE "contract_templates" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "contracts" ADD CONSTRAINT "contracts_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "contracts" ADD CONSTRAINT "contracts_client_fk" FOREIGN KEY ("agency_id","client_account_id") REFERENCES "public"."client_accounts"("agency_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "contracts" ADD CONSTRAINT "contracts_author_fk" FOREIGN KEY ("agency_id","author_user_id") REFERENCES "public"."users"("agency_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "contracts" ADD CONSTRAINT "contracts_staff_signer_fk" FOREIGN KEY ("agency_id","staff_signer_user_id") REFERENCES "public"."users"("agency_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "contract_events" ADD CONSTRAINT "contract_events_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "contract_events" ADD CONSTRAINT "contract_events_contract_fk" FOREIGN KEY ("agency_id","contract_id") REFERENCES "public"."contracts"("agency_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "contract_signatures" ADD CONSTRAINT "contract_signatures_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "contract_signatures" ADD CONSTRAINT "contract_signatures_contract_fk" FOREIGN KEY ("agency_id","contract_id") REFERENCES "public"."contracts"("agency_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "contract_templates" ADD CONSTRAINT "contract_templates_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "contracts_agency_id_idx" ON "contracts" USING btree ("agency_id");--> statement-breakpoint
CREATE INDEX "contracts_status_idx" ON "contracts" USING btree ("agency_id","status","ends_on");--> statement-breakpoint
CREATE INDEX "contracts_client_idx" ON "contracts" USING btree ("agency_id","client_account_id","status");--> statement-breakpoint
CREATE INDEX "contracts_author_idx" ON "contracts" USING btree ("agency_id","author_user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "contracts_file_storage_key" ON "contracts" USING btree ("file_storage_key");--> statement-breakpoint
CREATE INDEX "contract_events_agency_id_idx" ON "contract_events" USING btree ("agency_id");--> statement-breakpoint
CREATE INDEX "contract_events_contract_idx" ON "contract_events" USING btree ("agency_id","contract_id","created_at");--> statement-breakpoint
CREATE INDEX "contract_signatures_agency_id_idx" ON "contract_signatures" USING btree ("agency_id");--> statement-breakpoint
CREATE INDEX "contract_templates_agency_id_idx" ON "contract_templates" USING btree ("agency_id");--> statement-breakpoint
CREATE POLICY "tenant_isolation" ON "contracts" AS PERMISSIVE FOR ALL TO public USING ("contracts"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid) WITH CHECK ("contracts"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "tenant_isolation" ON "contract_events" AS PERMISSIVE FOR ALL TO public USING ("contract_events"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid) WITH CHECK ("contract_events"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "tenant_isolation" ON "contract_signatures" AS PERMISSIVE FOR ALL TO public USING ("contract_signatures"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid) WITH CHECK ("contract_signatures"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "tenant_isolation" ON "contract_templates" AS PERMISSIVE FOR ALL TO public USING ("contract_templates"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid) WITH CHECK ("contract_templates"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid);