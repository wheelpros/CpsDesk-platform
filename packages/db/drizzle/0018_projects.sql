CREATE TABLE "phase_assignments" (
	"agency_id" uuid NOT NULL,
	"phase_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"work_note" text,
	"status" text DEFAULT 'todo' NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "phase_assignments_agency_id_phase_id_user_id_pk" PRIMARY KEY("agency_id","phase_id","user_id"),
	CONSTRAINT "phase_assignments_work_note_length" CHECK (char_length("phase_assignments"."work_note") <= 2000),
	CONSTRAINT "phase_assignments_status_check" CHECK ("phase_assignments"."status" in ('todo', 'in_progress', 'done'))
);
--> statement-breakpoint
ALTER TABLE "phase_assignments" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "phase_teammates" (
	"agency_id" uuid NOT NULL,
	"phase_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"added_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "phase_teammates_agency_id_phase_id_user_id_pk" PRIMARY KEY("agency_id","phase_id","user_id")
);
--> statement-breakpoint
ALTER TABLE "phase_teammates" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "project_members" (
	"agency_id" uuid NOT NULL,
	"project_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"added_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "project_members_agency_id_project_id_user_id_pk" PRIMARY KEY("agency_id","project_id","user_id")
);
--> statement-breakpoint
ALTER TABLE "project_members" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "project_phases" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"agency_id" uuid NOT NULL,
	"project_id" uuid NOT NULL,
	"title" text NOT NULL,
	"link" text,
	"description" text,
	"date" date,
	"time" time,
	"due_date" date,
	"priority" text DEFAULT 'medium' NOT NULL,
	"notes" text,
	"status" text DEFAULT 'draft' NOT NULL,
	"is_complete" boolean DEFAULT false NOT NULL,
	"created_by" uuid,
	"client_notified_at" timestamp with time zone,
	"idempotency_key" text,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "project_phases_agency_id_id_key" UNIQUE("agency_id","id"),
	CONSTRAINT "project_phases_title_length" CHECK (char_length("project_phases"."title") between 1 and 200),
	CONSTRAINT "project_phases_link_check" CHECK ("project_phases"."link" is null or (char_length("project_phases"."link") <= 500 and "project_phases"."link" ~* '^https?://')),
	CONSTRAINT "project_phases_description_length" CHECK (char_length("project_phases"."description") <= 20000),
	CONSTRAINT "project_phases_notes_length" CHECK (char_length("project_phases"."notes") <= 5000),
	CONSTRAINT "project_phases_priority_check" CHECK ("project_phases"."priority" in ('low', 'medium', 'high')),
	CONSTRAINT "project_phases_status_check" CHECK ("project_phases"."status" in ('draft', 'published'))
);
--> statement-breakpoint
ALTER TABLE "project_phases" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "projects" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"agency_id" uuid NOT NULL,
	"client_account_id" uuid NOT NULL,
	"title" text NOT NULL,
	"description" text,
	"start_date" date NOT NULL,
	"end_date" date NOT NULL,
	"status" text DEFAULT 'planning' NOT NULL,
	"progress" integer DEFAULT 0 NOT NULL,
	"manager_user_id" uuid,
	"created_by" uuid,
	"idempotency_key" text,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "projects_agency_id_id_key" UNIQUE("agency_id","id"),
	CONSTRAINT "projects_title_length" CHECK (char_length("projects"."title") between 1 and 200),
	CONSTRAINT "projects_description_length" CHECK (char_length("projects"."description") <= 5000),
	CONSTRAINT "projects_dates_check" CHECK ("projects"."end_date" >= "projects"."start_date"),
	CONSTRAINT "projects_status_check" CHECK ("projects"."status" in ('planning', 'active', 'review', 'completed')),
	CONSTRAINT "projects_progress_check" CHECK ("projects"."progress" between 0 and 100)
);
--> statement-breakpoint
ALTER TABLE "projects" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "stored_files" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"agency_id" uuid NOT NULL,
	"project_id" uuid NOT NULL,
	"phase_id" uuid,
	"purpose" text NOT NULL,
	"name" text NOT NULL,
	"content_type" text NOT NULL,
	"size_bytes" bigint NOT NULL,
	"sha256" text NOT NULL,
	"storage_key" text NOT NULL,
	"created_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "stored_files_agency_id_id_key" UNIQUE("agency_id","id"),
	CONSTRAINT "stored_files_purpose_check" CHECK (("stored_files"."purpose" = 'project_image' and "stored_files"."phase_id" is null) or ("stored_files"."purpose" in ('phase_cover', 'phase_team', 'phase_client', 'phase_gallery') and "stored_files"."phase_id" is not null)),
	CONSTRAINT "stored_files_name_length" CHECK (char_length("stored_files"."name") between 1 and 255),
	CONSTRAINT "stored_files_size_check" CHECK ("stored_files"."size_bytes" between 1 and 8388608)
);
--> statement-breakpoint
ALTER TABLE "stored_files" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "phase_assignments" ADD CONSTRAINT "phase_assignments_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "phase_assignments" ADD CONSTRAINT "phase_assignments_teammate_fk" FOREIGN KEY ("agency_id","phase_id","user_id") REFERENCES "public"."phase_teammates"("agency_id","phase_id","user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "phase_teammates" ADD CONSTRAINT "phase_teammates_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "phase_teammates" ADD CONSTRAINT "phase_teammates_phase_fk" FOREIGN KEY ("agency_id","phase_id") REFERENCES "public"."project_phases"("agency_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "phase_teammates" ADD CONSTRAINT "phase_teammates_user_fk" FOREIGN KEY ("agency_id","user_id") REFERENCES "public"."users"("agency_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_members" ADD CONSTRAINT "project_members_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_members" ADD CONSTRAINT "project_members_project_fk" FOREIGN KEY ("agency_id","project_id") REFERENCES "public"."projects"("agency_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_members" ADD CONSTRAINT "project_members_user_fk" FOREIGN KEY ("agency_id","user_id") REFERENCES "public"."users"("agency_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_phases" ADD CONSTRAINT "project_phases_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_phases" ADD CONSTRAINT "project_phases_project_fk" FOREIGN KEY ("agency_id","project_id") REFERENCES "public"."projects"("agency_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "projects" ADD CONSTRAINT "projects_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "projects" ADD CONSTRAINT "projects_client_fk" FOREIGN KEY ("agency_id","client_account_id") REFERENCES "public"."client_accounts"("agency_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stored_files" ADD CONSTRAINT "stored_files_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stored_files" ADD CONSTRAINT "stored_files_project_fk" FOREIGN KEY ("agency_id","project_id") REFERENCES "public"."projects"("agency_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stored_files" ADD CONSTRAINT "stored_files_phase_fk" FOREIGN KEY ("agency_id","phase_id") REFERENCES "public"."project_phases"("agency_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "phase_assignments_user_idx" ON "phase_assignments" USING btree ("agency_id","user_id");--> statement-breakpoint
CREATE INDEX "phase_teammates_user_idx" ON "phase_teammates" USING btree ("agency_id","user_id");--> statement-breakpoint
CREATE INDEX "project_members_user_idx" ON "project_members" USING btree ("agency_id","user_id");--> statement-breakpoint
CREATE INDEX "project_phases_agency_id_idx" ON "project_phases" USING btree ("agency_id");--> statement-breakpoint
CREATE INDEX "project_phases_project_idx" ON "project_phases" USING btree ("agency_id","project_id");--> statement-breakpoint
CREATE UNIQUE INDEX "project_phases_idempotency_key" ON "project_phases" USING btree ("agency_id","project_id","created_by","idempotency_key");--> statement-breakpoint
CREATE INDEX "projects_agency_id_idx" ON "projects" USING btree ("agency_id");--> statement-breakpoint
CREATE INDEX "projects_client_idx" ON "projects" USING btree ("agency_id","client_account_id");--> statement-breakpoint
CREATE UNIQUE INDEX "projects_idempotency_key" ON "projects" USING btree ("agency_id","created_by","idempotency_key");--> statement-breakpoint
CREATE INDEX "stored_files_agency_id_idx" ON "stored_files" USING btree ("agency_id");--> statement-breakpoint
CREATE INDEX "stored_files_project_idx" ON "stored_files" USING btree ("agency_id","project_id");--> statement-breakpoint
CREATE INDEX "stored_files_phase_idx" ON "stored_files" USING btree ("agency_id","phase_id");--> statement-breakpoint
CREATE UNIQUE INDEX "stored_files_storage_key" ON "stored_files" USING btree ("storage_key");--> statement-breakpoint
CREATE UNIQUE INDEX "stored_files_one_project_image" ON "stored_files" USING btree ("agency_id","project_id") WHERE "stored_files"."purpose" = 'project_image';--> statement-breakpoint
CREATE UNIQUE INDEX "stored_files_one_phase_cover" ON "stored_files" USING btree ("agency_id","phase_id") WHERE "stored_files"."purpose" = 'phase_cover';--> statement-breakpoint
CREATE POLICY "tenant_isolation" ON "phase_assignments" AS PERMISSIVE FOR ALL TO public USING ("phase_assignments"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid) WITH CHECK ("phase_assignments"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "tenant_isolation" ON "phase_teammates" AS PERMISSIVE FOR ALL TO public USING ("phase_teammates"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid) WITH CHECK ("phase_teammates"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "tenant_isolation" ON "project_members" AS PERMISSIVE FOR ALL TO public USING ("project_members"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid) WITH CHECK ("project_members"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "tenant_isolation" ON "project_phases" AS PERMISSIVE FOR ALL TO public USING ("project_phases"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid) WITH CHECK ("project_phases"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "tenant_isolation" ON "projects" AS PERMISSIVE FOR ALL TO public USING ("projects"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid) WITH CHECK ("projects"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "tenant_isolation" ON "stored_files" AS PERMISSIVE FOR ALL TO public USING ("stored_files"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid) WITH CHECK ("stored_files"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid);