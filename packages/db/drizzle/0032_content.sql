CREATE TABLE "content_approval_rounds" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"agency_id" uuid NOT NULL,
	"post_id" uuid NOT NULL,
	"asked_by" uuid,
	"note" text,
	"post_version" integer NOT NULL,
	"snapshot" jsonb NOT NULL,
	"asked_at" timestamp with time zone DEFAULT now() NOT NULL,
	"outcome" text,
	"answered_by" uuid,
	"comment" text,
	"answered_at" timestamp with time zone,
	CONSTRAINT "content_approval_rounds_agency_id_id_key" UNIQUE("agency_id","id"),
	CONSTRAINT "content_approval_rounds_note_length" CHECK (char_length("content_approval_rounds"."note") <= 2000),
	CONSTRAINT "content_approval_rounds_comment_length" CHECK (char_length("content_approval_rounds"."comment") <= 2000),
	CONSTRAINT "content_approval_rounds_outcome_check" CHECK ("content_approval_rounds"."outcome" in ('approved', 'changes_requested', 'withdrawn')),
	CONSTRAINT "content_approval_rounds_changes_need_comment" CHECK ("content_approval_rounds"."outcome" is distinct from 'changes_requested' or char_length("content_approval_rounds"."comment") > 0)
);
--> statement-breakpoint
ALTER TABLE "content_approval_rounds" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "content_files" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"agency_id" uuid NOT NULL,
	"post_id" uuid NOT NULL,
	"purpose" text NOT NULL,
	"position" integer DEFAULT 0 NOT NULL,
	"name" text NOT NULL,
	"content_type" text NOT NULL,
	"size_bytes" bigint NOT NULL,
	"sha256" text NOT NULL,
	"storage_key" text NOT NULL,
	"created_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "content_files_agency_id_id_key" UNIQUE("agency_id","id"),
	CONSTRAINT "content_files_purpose_check" CHECK ("content_files"."purpose" in ('image', 'team', 'client')),
	CONSTRAINT "content_files_name_length" CHECK (char_length("content_files"."name") between 1 and 255),
	CONSTRAINT "content_files_size_check" CHECK ("content_files"."size_bytes" between 1 and 10485760)
);
--> statement-breakpoint
ALTER TABLE "content_files" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "content_posts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"agency_id" uuid NOT NULL,
	"client_account_id" uuid,
	"title" text NOT NULL,
	"caption" text DEFAULT '' NOT NULL,
	"link" text,
	"type" text NOT NULL,
	"platform" text,
	"shape" text DEFAULT 'square' NOT NULL,
	"date" date,
	"time" time,
	"status" text DEFAULT 'draft' NOT NULL,
	"priority" text DEFAULT 'medium' NOT NULL,
	"due_date" date,
	"notes" text,
	"approval" text,
	"approval_before" text,
	"created_by" uuid,
	"client_notified_at" timestamp with time zone,
	"idempotency_key" text,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "content_posts_agency_id_id_key" UNIQUE("agency_id","id"),
	CONSTRAINT "content_posts_title_length" CHECK (char_length("content_posts"."title") between 1 and 200),
	CONSTRAINT "content_posts_caption_length" CHECK (char_length("content_posts"."caption") <= 30000),
	CONSTRAINT "content_posts_link_check" CHECK ("content_posts"."link" is null or (char_length("content_posts"."link") <= 500 and "content_posts"."link" ~* '^https?://')),
	CONSTRAINT "content_posts_platform_length" CHECK (char_length("content_posts"."platform") between 1 and 60),
	CONSTRAINT "content_posts_notes_length" CHECK (char_length("content_posts"."notes") <= 5000),
	CONSTRAINT "content_posts_type_check" CHECK ("content_posts"."type" in ('social', 'videos', 'articles', 'campaign', 'photos', 'events', 'reports', 'design', 'training', 'newsletter')),
	CONSTRAINT "content_posts_shape_check" CHECK ("content_posts"."shape" in ('square', 'portrait', 'story', 'landscape')),
	CONSTRAINT "content_posts_status_check" CHECK ("content_posts"."status" in ('draft', 'published')),
	CONSTRAINT "content_posts_priority_check" CHECK ("content_posts"."priority" in ('low', 'medium', 'high')),
	CONSTRAINT "content_posts_approval_check" CHECK ("content_posts"."approval" in ('pending', 'approved', 'changes_requested', 'edited')
        and ("content_posts"."approval" is distinct from 'pending' or "content_posts"."client_account_id" is not null))
);
--> statement-breakpoint
ALTER TABLE "content_posts" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "content_teammates" (
	"agency_id" uuid NOT NULL,
	"post_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"work_note" text,
	"status" text DEFAULT 'todo' NOT NULL,
	"added_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "content_teammates_agency_id_post_id_user_id_pk" PRIMARY KEY("agency_id","post_id","user_id"),
	CONSTRAINT "content_teammates_work_note_length" CHECK (char_length("content_teammates"."work_note") <= 2000),
	CONSTRAINT "content_teammates_status_check" CHECK ("content_teammates"."status" in ('todo', 'in_progress', 'done'))
);
--> statement-breakpoint
ALTER TABLE "content_teammates" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "content_approval_rounds" ADD CONSTRAINT "content_approval_rounds_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "content_approval_rounds" ADD CONSTRAINT "content_approval_rounds_post_fk" FOREIGN KEY ("agency_id","post_id") REFERENCES "public"."content_posts"("agency_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "content_files" ADD CONSTRAINT "content_files_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "content_files" ADD CONSTRAINT "content_files_post_fk" FOREIGN KEY ("agency_id","post_id") REFERENCES "public"."content_posts"("agency_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "content_posts" ADD CONSTRAINT "content_posts_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "content_posts" ADD CONSTRAINT "content_posts_client_fk" FOREIGN KEY ("agency_id","client_account_id") REFERENCES "public"."client_accounts"("agency_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "content_teammates" ADD CONSTRAINT "content_teammates_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "content_teammates" ADD CONSTRAINT "content_teammates_post_fk" FOREIGN KEY ("agency_id","post_id") REFERENCES "public"."content_posts"("agency_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "content_teammates" ADD CONSTRAINT "content_teammates_user_fk" FOREIGN KEY ("agency_id","user_id") REFERENCES "public"."users"("agency_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "content_approval_rounds_agency_id_idx" ON "content_approval_rounds" USING btree ("agency_id");--> statement-breakpoint
CREATE INDEX "content_approval_rounds_post_idx" ON "content_approval_rounds" USING btree ("agency_id","post_id","asked_at");--> statement-breakpoint
CREATE UNIQUE INDEX "content_approval_rounds_one_open" ON "content_approval_rounds" USING btree ("agency_id","post_id") WHERE "content_approval_rounds"."outcome" is null;--> statement-breakpoint
CREATE INDEX "content_files_agency_id_idx" ON "content_files" USING btree ("agency_id");--> statement-breakpoint
CREATE INDEX "content_files_post_idx" ON "content_files" USING btree ("agency_id","post_id","purpose","position");--> statement-breakpoint
CREATE UNIQUE INDEX "content_files_storage_key" ON "content_files" USING btree ("storage_key");--> statement-breakpoint
CREATE INDEX "content_posts_agency_id_idx" ON "content_posts" USING btree ("agency_id");--> statement-breakpoint
CREATE INDEX "content_posts_client_idx" ON "content_posts" USING btree ("agency_id","client_account_id");--> statement-breakpoint
CREATE UNIQUE INDEX "content_posts_idempotency_key" ON "content_posts" USING btree ("agency_id","created_by","idempotency_key");--> statement-breakpoint
CREATE INDEX "content_teammates_user_idx" ON "content_teammates" USING btree ("agency_id","user_id");--> statement-breakpoint
CREATE POLICY "tenant_isolation" ON "content_approval_rounds" AS PERMISSIVE FOR ALL TO public USING ("content_approval_rounds"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid) WITH CHECK ("content_approval_rounds"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "tenant_isolation" ON "content_files" AS PERMISSIVE FOR ALL TO public USING ("content_files"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid) WITH CHECK ("content_files"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "tenant_isolation" ON "content_posts" AS PERMISSIVE FOR ALL TO public USING ("content_posts"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid) WITH CHECK ("content_posts"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "tenant_isolation" ON "content_teammates" AS PERMISSIVE FOR ALL TO public USING ("content_teammates"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid) WITH CHECK ("content_teammates"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid);