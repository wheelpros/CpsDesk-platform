CREATE TABLE "library_files" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"agency_id" uuid NOT NULL,
	"owner_user_id" uuid NOT NULL,
	"folder_id" uuid,
	"name" text NOT NULL,
	"kind" text NOT NULL,
	"content_type" text NOT NULL,
	"size_bytes" bigint NOT NULL,
	"sha256" text NOT NULL,
	"storage_key" text NOT NULL,
	"preview_key" text,
	"team_access" text DEFAULT 'none' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "library_files_agency_id_id_key" UNIQUE("agency_id","id"),
	CONSTRAINT "library_files_name_length" CHECK (char_length("library_files"."name") between 1 and 255),
	CONSTRAINT "library_files_size_check" CHECK ("library_files"."size_bytes" between 1 and 52428800),
	CONSTRAINT "library_files_kind_check" CHECK ("library_files"."kind" in ('pdf', 'document', 'sheet', 'image', 'media', 'archive')),
	CONSTRAINT "library_files_team_access_check" CHECK ("library_files"."team_access" in ('none', 'everyone', 'people'))
);
--> statement-breakpoint
ALTER TABLE "library_files" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "library_folders" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"agency_id" uuid NOT NULL,
	"owner_user_id" uuid NOT NULL,
	"name" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "library_folders_agency_id_id_key" UNIQUE("agency_id","id"),
	CONSTRAINT "library_folders_name_length" CHECK (char_length("library_folders"."name") between 1 and 80)
);
--> statement-breakpoint
ALTER TABLE "library_folders" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "library_shares" (
	"agency_id" uuid NOT NULL,
	"file_id" uuid NOT NULL,
	"client_account_id" uuid NOT NULL,
	"shared_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "library_shares_agency_id_file_id_client_account_id_pk" PRIMARY KEY("agency_id","file_id","client_account_id")
);
--> statement-breakpoint
ALTER TABLE "library_shares" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "library_team_shares" (
	"agency_id" uuid NOT NULL,
	"file_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"shared_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "library_team_shares_agency_id_file_id_user_id_pk" PRIMARY KEY("agency_id","file_id","user_id")
);
--> statement-breakpoint
ALTER TABLE "library_team_shares" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "library_views" (
	"agency_id" uuid NOT NULL,
	"file_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"viewed_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "library_views_agency_id_file_id_user_id_pk" PRIMARY KEY("agency_id","file_id","user_id")
);
--> statement-breakpoint
ALTER TABLE "library_views" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "library_files" ADD CONSTRAINT "library_files_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "library_files" ADD CONSTRAINT "library_files_owner_fk" FOREIGN KEY ("agency_id","owner_user_id") REFERENCES "public"."users"("agency_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "library_folders" ADD CONSTRAINT "library_folders_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "library_folders" ADD CONSTRAINT "library_folders_owner_fk" FOREIGN KEY ("agency_id","owner_user_id") REFERENCES "public"."users"("agency_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "library_shares" ADD CONSTRAINT "library_shares_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "library_shares" ADD CONSTRAINT "library_shares_file_fk" FOREIGN KEY ("agency_id","file_id") REFERENCES "public"."library_files"("agency_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "library_shares" ADD CONSTRAINT "library_shares_client_fk" FOREIGN KEY ("agency_id","client_account_id") REFERENCES "public"."client_accounts"("agency_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "library_team_shares" ADD CONSTRAINT "library_team_shares_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "library_team_shares" ADD CONSTRAINT "library_team_shares_file_fk" FOREIGN KEY ("agency_id","file_id") REFERENCES "public"."library_files"("agency_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "library_team_shares" ADD CONSTRAINT "library_team_shares_user_fk" FOREIGN KEY ("agency_id","user_id") REFERENCES "public"."users"("agency_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "library_views" ADD CONSTRAINT "library_views_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "library_views" ADD CONSTRAINT "library_views_file_fk" FOREIGN KEY ("agency_id","file_id") REFERENCES "public"."library_files"("agency_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "library_views" ADD CONSTRAINT "library_views_user_fk" FOREIGN KEY ("agency_id","user_id") REFERENCES "public"."users"("agency_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "library_files_agency_id_idx" ON "library_files" USING btree ("agency_id");--> statement-breakpoint
CREATE INDEX "library_files_owner_idx" ON "library_files" USING btree ("agency_id","owner_user_id","created_at" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "library_files_folder_idx" ON "library_files" USING btree ("agency_id","folder_id");--> statement-breakpoint
CREATE INDEX "library_files_everyone_idx" ON "library_files" USING btree ("agency_id","created_at" DESC NULLS LAST) WHERE "library_files"."team_access" = 'everyone';--> statement-breakpoint
CREATE UNIQUE INDEX "library_files_storage_key" ON "library_files" USING btree ("storage_key");--> statement-breakpoint
CREATE INDEX "library_folders_agency_id_idx" ON "library_folders" USING btree ("agency_id");--> statement-breakpoint
CREATE INDEX "library_folders_owner_idx" ON "library_folders" USING btree ("agency_id","owner_user_id");--> statement-breakpoint
CREATE INDEX "library_shares_client_idx" ON "library_shares" USING btree ("agency_id","client_account_id","shared_at" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "library_team_shares_user_idx" ON "library_team_shares" USING btree ("agency_id","user_id");--> statement-breakpoint
CREATE INDEX "library_views_user_idx" ON "library_views" USING btree ("agency_id","user_id");--> statement-breakpoint
CREATE POLICY "tenant_isolation" ON "library_files" AS PERMISSIVE FOR ALL TO public USING ("library_files"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid) WITH CHECK ("library_files"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "tenant_isolation" ON "library_folders" AS PERMISSIVE FOR ALL TO public USING ("library_folders"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid) WITH CHECK ("library_folders"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "tenant_isolation" ON "library_shares" AS PERMISSIVE FOR ALL TO public USING ("library_shares"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid) WITH CHECK ("library_shares"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "tenant_isolation" ON "library_team_shares" AS PERMISSIVE FOR ALL TO public USING ("library_team_shares"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid) WITH CHECK ("library_team_shares"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "tenant_isolation" ON "library_views" AS PERMISSIVE FOR ALL TO public USING ("library_views"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid) WITH CHECK ("library_views"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid);