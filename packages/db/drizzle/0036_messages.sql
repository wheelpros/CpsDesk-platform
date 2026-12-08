CREATE TABLE "chat_messages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"agency_id" uuid NOT NULL,
	"chat_id" uuid NOT NULL,
	"seq" integer NOT NULL,
	"sender_user_id" uuid NOT NULL,
	"sender_name" text NOT NULL,
	"body" text NOT NULL,
	"reply_to_id" uuid,
	"link_type" text,
	"link_id" uuid,
	"client_ref" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"edited_at" timestamp with time zone,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "chat_messages_agency_id_id_key" UNIQUE("agency_id","id"),
	CONSTRAINT "chat_messages_seq_key" UNIQUE("agency_id","chat_id","seq"),
	CONSTRAINT "chat_messages_seq_check" CHECK ("chat_messages"."seq" > 0),
	CONSTRAINT "chat_messages_body_length" CHECK (char_length("chat_messages"."body") <= 2000
       and ("chat_messages"."deleted_at" is not null or char_length(btrim("chat_messages"."body")) > 0)),
	CONSTRAINT "chat_messages_sender_name_length" CHECK (char_length("chat_messages"."sender_name") between 1 and 150),
	CONSTRAINT "chat_messages_link_check" CHECK (("chat_messages"."link_type" is null) = ("chat_messages"."link_id" is null)
       and ("chat_messages"."link_type" is null or "chat_messages"."link_type" in ('project', 'phase', 'post', 'form')))
);
--> statement-breakpoint
ALTER TABLE "chat_messages" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "chat_mutes" (
	"agency_id" uuid NOT NULL,
	"chat_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"muted_until" timestamp with time zone NOT NULL,
	CONSTRAINT "chat_mutes_agency_id_chat_id_user_id_pk" PRIMARY KEY("agency_id","chat_id","user_id")
);
--> statement-breakpoint
ALTER TABLE "chat_mutes" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "chats" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"agency_id" uuid NOT NULL,
	"kind" text NOT NULL,
	"staff_user_id" uuid NOT NULL,
	"peer_user_id" uuid,
	"client_account_id" uuid,
	"last_seq" integer DEFAULT 0 NOT NULL,
	"last_message_at" timestamp with time zone,
	"a_delivered_seq" integer DEFAULT 0 NOT NULL,
	"a_read_seq" integer DEFAULT 0 NOT NULL,
	"b_delivered_seq" integer DEFAULT 0 NOT NULL,
	"b_read_seq" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chats_agency_id_id_key" UNIQUE("agency_id","id"),
	CONSTRAINT "chats_kind_check" CHECK ("chats"."kind" in ('staff', 'client')),
	CONSTRAINT "chats_sides_check" CHECK (("chats"."kind" = 'staff' and "chats"."peer_user_id" is not null and "chats"."client_account_id" is null and "chats"."staff_user_id" < "chats"."peer_user_id")
       or ("chats"."kind" = 'client' and "chats"."peer_user_id" is null and "chats"."client_account_id" is not null)),
	CONSTRAINT "chats_marks_check" CHECK (least("chats"."a_delivered_seq", "chats"."a_read_seq", "chats"."b_delivered_seq", "chats"."b_read_seq") >= 0
       and greatest("chats"."a_delivered_seq", "chats"."a_read_seq", "chats"."b_delivered_seq", "chats"."b_read_seq") <= "chats"."last_seq")
);
--> statement-breakpoint
ALTER TABLE "chats" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "message_settings" (
	"agency_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"email_unread" boolean DEFAULT true NOT NULL,
	"last_seen_at" timestamp with time zone,
	"last_emailed_at" timestamp with time zone,
	CONSTRAINT "message_settings_agency_id_user_id_pk" PRIMARY KEY("agency_id","user_id")
);
--> statement-breakpoint
ALTER TABLE "message_settings" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "push_subscriptions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"agency_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"endpoint" text NOT NULL,
	"p256dh" text NOT NULL,
	"auth" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "push_subscriptions_agency_id_id_key" UNIQUE("agency_id","id"),
	CONSTRAINT "push_subscriptions_endpoint_key" UNIQUE("agency_id","endpoint"),
	CONSTRAINT "push_subscriptions_endpoint_length" CHECK (char_length("push_subscriptions"."endpoint") between 1 and 1000),
	CONSTRAINT "push_subscriptions_keys_length" CHECK (char_length("push_subscriptions"."p256dh") between 1 and 200 and char_length("push_subscriptions"."auth") between 1 and 100)
);
--> statement-breakpoint
ALTER TABLE "push_subscriptions" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "chat_messages" ADD CONSTRAINT "chat_messages_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "chat_messages" ADD CONSTRAINT "chat_messages_chat_fk" FOREIGN KEY ("agency_id","chat_id") REFERENCES "public"."chats"("agency_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "chat_mutes" ADD CONSTRAINT "chat_mutes_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "chat_mutes" ADD CONSTRAINT "chat_mutes_chat_fk" FOREIGN KEY ("agency_id","chat_id") REFERENCES "public"."chats"("agency_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "chat_mutes" ADD CONSTRAINT "chat_mutes_user_fk" FOREIGN KEY ("agency_id","user_id") REFERENCES "public"."users"("agency_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "chats" ADD CONSTRAINT "chats_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "chats" ADD CONSTRAINT "chats_staff_fk" FOREIGN KEY ("agency_id","staff_user_id") REFERENCES "public"."users"("agency_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "chats" ADD CONSTRAINT "chats_peer_fk" FOREIGN KEY ("agency_id","peer_user_id") REFERENCES "public"."users"("agency_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "chats" ADD CONSTRAINT "chats_client_fk" FOREIGN KEY ("agency_id","client_account_id") REFERENCES "public"."client_accounts"("agency_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "message_settings" ADD CONSTRAINT "message_settings_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "message_settings" ADD CONSTRAINT "message_settings_user_fk" FOREIGN KEY ("agency_id","user_id") REFERENCES "public"."users"("agency_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "push_subscriptions" ADD CONSTRAINT "push_subscriptions_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "push_subscriptions" ADD CONSTRAINT "push_subscriptions_user_fk" FOREIGN KEY ("agency_id","user_id") REFERENCES "public"."users"("agency_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "chat_messages_agency_id_idx" ON "chat_messages" USING btree ("agency_id");--> statement-breakpoint
CREATE UNIQUE INDEX "chat_messages_client_ref_key" ON "chat_messages" USING btree ("agency_id","chat_id","sender_user_id","client_ref") WHERE "chat_messages"."client_ref" is not null;--> statement-breakpoint
CREATE INDEX "chat_mutes_user_idx" ON "chat_mutes" USING btree ("agency_id","user_id");--> statement-breakpoint
CREATE INDEX "chats_agency_id_idx" ON "chats" USING btree ("agency_id");--> statement-breakpoint
CREATE INDEX "chats_staff_idx" ON "chats" USING btree ("agency_id","staff_user_id");--> statement-breakpoint
CREATE INDEX "chats_peer_idx" ON "chats" USING btree ("agency_id","peer_user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "chats_staff_pair_key" ON "chats" USING btree ("agency_id","staff_user_id","peer_user_id") WHERE "chats"."kind" = 'staff';--> statement-breakpoint
CREATE UNIQUE INDEX "chats_client_key" ON "chats" USING btree ("agency_id","client_account_id","staff_user_id") WHERE "chats"."kind" = 'client';--> statement-breakpoint
CREATE INDEX "push_subscriptions_agency_id_idx" ON "push_subscriptions" USING btree ("agency_id");--> statement-breakpoint
CREATE INDEX "push_subscriptions_user_idx" ON "push_subscriptions" USING btree ("agency_id","user_id");--> statement-breakpoint
CREATE POLICY "tenant_isolation" ON "chat_messages" AS PERMISSIVE FOR ALL TO public USING ("chat_messages"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid) WITH CHECK ("chat_messages"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "tenant_isolation" ON "chat_mutes" AS PERMISSIVE FOR ALL TO public USING ("chat_mutes"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid) WITH CHECK ("chat_mutes"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "tenant_isolation" ON "chats" AS PERMISSIVE FOR ALL TO public USING ("chats"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid) WITH CHECK ("chats"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "tenant_isolation" ON "message_settings" AS PERMISSIVE FOR ALL TO public USING ("message_settings"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid) WITH CHECK ("message_settings"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "tenant_isolation" ON "push_subscriptions" AS PERMISSIVE FOR ALL TO public USING ("push_subscriptions"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid) WITH CHECK ("push_subscriptions"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid);