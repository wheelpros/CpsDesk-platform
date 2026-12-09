CREATE TABLE "notifications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"agency_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"type" text NOT NULL,
	"category" text NOT NULL,
	"target_type" text NOT NULL,
	"target_id" uuid NOT NULL,
	"params" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"group_key" text,
	"group_count" integer DEFAULT 1 NOT NULL,
	"read_at" timestamp with time zone,
	"target_gone_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "notifications_agency_id_id_key" UNIQUE("agency_id","id"),
	CONSTRAINT "notifications_type_length" CHECK (char_length("notifications"."type") between 3 and 60),
	CONSTRAINT "notifications_target_type_length" CHECK (char_length("notifications"."target_type") between 1 and 40),
	CONSTRAINT "notifications_group_key_length" CHECK (char_length("notifications"."group_key") <= 200),
	CONSTRAINT "notifications_group_count_positive" CHECK ("notifications"."group_count" >= 1),
	CONSTRAINT "notifications_category_check" CHECK ("notifications"."category" in ('forms', 'calendar', 'content', 'projects', 'files', 'leads', 'clients', 'announcements', 'reports'))
);
--> statement-breakpoint
ALTER TABLE "notifications" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "notification_preferences" (
	"agency_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"category" text NOT NULL,
	"email" boolean NOT NULL,
	"push" boolean NOT NULL,
	CONSTRAINT "notification_preferences_agency_id_user_id_category_pk" PRIMARY KEY("agency_id","user_id","category"),
	CONSTRAINT "notification_preferences_category_check" CHECK ("notification_preferences"."category" in ('forms', 'calendar', 'content', 'projects', 'files', 'leads', 'clients', 'announcements', 'reports'))
);
--> statement-breakpoint
ALTER TABLE "notification_preferences" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "notification_settings" (
	"agency_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"sound" boolean DEFAULT true NOT NULL,
	CONSTRAINT "notification_settings_agency_id_user_id_pk" PRIMARY KEY("agency_id","user_id")
);
--> statement-breakpoint
ALTER TABLE "notification_settings" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "announcements" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"agency_id" uuid NOT NULL,
	"audience" text NOT NULL,
	"title" text NOT NULL,
	"body" text NOT NULL,
	"event_date" date,
	"image_key" text,
	"emailed" boolean DEFAULT false NOT NULL,
	"sent_by_user_id" uuid,
	"sent_by_name" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "announcements_agency_id_id_key" UNIQUE("agency_id","id"),
	CONSTRAINT "announcements_audience_check" CHECK ("announcements"."audience" in ('team', 'clients')),
	CONSTRAINT "announcements_title_length" CHECK (char_length("announcements"."title") between 1 and 150),
	CONSTRAINT "announcements_body_length" CHECK (char_length("announcements"."body") between 1 and 2000)
);
--> statement-breakpoint
ALTER TABLE "announcements" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_user_fk" FOREIGN KEY ("agency_id","user_id") REFERENCES "public"."users"("agency_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notification_preferences" ADD CONSTRAINT "notification_preferences_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notification_preferences" ADD CONSTRAINT "notification_preferences_user_fk" FOREIGN KEY ("agency_id","user_id") REFERENCES "public"."users"("agency_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notification_settings" ADD CONSTRAINT "notification_settings_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notification_settings" ADD CONSTRAINT "notification_settings_user_fk" FOREIGN KEY ("agency_id","user_id") REFERENCES "public"."users"("agency_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "announcements" ADD CONSTRAINT "announcements_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "notifications_agency_id_idx" ON "notifications" USING btree ("agency_id");--> statement-breakpoint
CREATE INDEX "notifications_inbox_idx" ON "notifications" USING btree ("agency_id","user_id","created_at" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "notifications_unread_idx" ON "notifications" USING btree ("agency_id","user_id") WHERE "notifications"."read_at" is null;--> statement-breakpoint
CREATE INDEX "notifications_target_idx" ON "notifications" USING btree ("agency_id","target_type","target_id");--> statement-breakpoint
CREATE UNIQUE INDEX "notifications_open_group_key" ON "notifications" USING btree ("agency_id","user_id","group_key") WHERE "notifications"."read_at" is null and "notifications"."group_key" is not null;--> statement-breakpoint
CREATE INDEX "announcements_agency_id_idx" ON "announcements" USING btree ("agency_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "announcements_image_key" ON "announcements" USING btree ("image_key");--> statement-breakpoint
CREATE POLICY "tenant_isolation" ON "notifications" AS PERMISSIVE FOR ALL TO public USING ("notifications"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid) WITH CHECK ("notifications"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "tenant_isolation" ON "notification_preferences" AS PERMISSIVE FOR ALL TO public USING ("notification_preferences"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid) WITH CHECK ("notification_preferences"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "tenant_isolation" ON "notification_settings" AS PERMISSIVE FOR ALL TO public USING ("notification_settings"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid) WITH CHECK ("notification_settings"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "tenant_isolation" ON "announcements" AS PERMISSIVE FOR ALL TO public USING ("announcements"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid) WITH CHECK ("announcements"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid);