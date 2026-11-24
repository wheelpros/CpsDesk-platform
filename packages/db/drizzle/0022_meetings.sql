CREATE TABLE "booking_request_links" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"agency_id" uuid NOT NULL,
	"booking_request_id" uuid NOT NULL,
	"user_id" uuid,
	"email" text NOT NULL,
	"token_hash" text NOT NULL,
	"opened_at" timestamp with time zone,
	"used_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "booking_request_links_agency_id_id_key" UNIQUE("agency_id","id")
);
--> statement-breakpoint
ALTER TABLE "booking_request_links" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "booking_requests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"agency_id" uuid NOT NULL,
	"host_user_id" uuid NOT NULL,
	"client_account_id" uuid,
	"guest_name" text,
	"guest_email" text,
	"topic" text NOT NULL,
	"notes" text,
	"duration_minutes" integer NOT NULL,
	"window_from" date NOT NULL,
	"window_to" date NOT NULL,
	"status" text DEFAULT 'open' NOT NULL,
	"meeting_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "booking_requests_agency_id_id_key" UNIQUE("agency_id","id"),
	CONSTRAINT "booking_requests_attendee_check" CHECK (("booking_requests"."client_account_id" is null) <> ("booking_requests"."guest_email" is null)),
	CONSTRAINT "booking_requests_topic_length" CHECK (char_length("booking_requests"."topic") between 1 and 200),
	CONSTRAINT "booking_requests_notes_length" CHECK (char_length("booking_requests"."notes") <= 2000),
	CONSTRAINT "booking_requests_duration_check" CHECK ("booking_requests"."duration_minutes" between 5 and 480),
	CONSTRAINT "booking_requests_window_check" CHECK ("booking_requests"."window_to" >= "booking_requests"."window_from"),
	CONSTRAINT "booking_requests_status_check" CHECK ("booking_requests"."status" in ('open', 'picked', 'closed', 'cancelled'))
);
--> statement-breakpoint
ALTER TABLE "booking_requests" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "meetings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"agency_id" uuid NOT NULL,
	"client_account_id" uuid,
	"guest_name" text,
	"guest_email" text,
	"host_user_id" uuid,
	"requested_by" text NOT NULL,
	"source" text NOT NULL,
	"requested_by_user_id" uuid,
	"answered_by_user_id" uuid,
	"answered_at" timestamp with time zone,
	"topic" text NOT NULL,
	"notes" text,
	"attendee_message" text,
	"starts_at" timestamp with time zone NOT NULL,
	"duration_minutes" integer NOT NULL,
	"time_zone" text NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"cancel_reason" text,
	"booking_request_id" uuid,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "meetings_agency_id_id_key" UNIQUE("agency_id","id"),
	CONSTRAINT "meetings_attendee_check" CHECK (("meetings"."client_account_id" is null) <> ("meetings"."guest_email" is null)),
	CONSTRAINT "meetings_guest_check" CHECK ("meetings"."guest_email" is null or ("meetings"."guest_name" is not null and char_length("meetings"."guest_name") between 1 and 150 and char_length("meetings"."guest_email") between 3 and 190)),
	CONSTRAINT "meetings_topic_length" CHECK (char_length("meetings"."topic") between 1 and 200),
	CONSTRAINT "meetings_notes_length" CHECK (char_length("meetings"."notes") <= 2000),
	CONSTRAINT "meetings_message_length" CHECK (char_length("meetings"."attendee_message") <= 1000),
	CONSTRAINT "meetings_cancel_reason_length" CHECK (char_length("meetings"."cancel_reason") <= 500),
	CONSTRAINT "meetings_duration_check" CHECK ("meetings"."duration_minutes" between 5 and 480),
	CONSTRAINT "meetings_time_zone_length" CHECK (char_length("meetings"."time_zone") between 1 and 64),
	CONSTRAINT "meetings_status_check" CHECK ("meetings"."status" in ('pending', 'confirmed', 'declined', 'cancelled')),
	CONSTRAINT "meetings_requested_by_check" CHECK ("meetings"."requested_by" in ('staff', 'client')),
	CONSTRAINT "meetings_source_check" CHECK ("meetings"."source" in ('direct', 'proposal', 'request', 'booking'))
);
--> statement-breakpoint
ALTER TABLE "meetings" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "staff_availability" (
	"agency_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"time_zone" text NOT NULL,
	"slot_minutes" integer DEFAULT 30 NOT NULL,
	"buffer_minutes" integer DEFAULT 0 NOT NULL,
	"notice_hours" integer DEFAULT 24 NOT NULL,
	"horizon_days" integer DEFAULT 30 NOT NULL,
	"weekly" jsonb NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "staff_availability_agency_id_user_id_pk" PRIMARY KEY("agency_id","user_id"),
	CONSTRAINT "staff_availability_slot_check" CHECK ("staff_availability"."slot_minutes" in (15, 30, 45, 60)),
	CONSTRAINT "staff_availability_buffer_check" CHECK ("staff_availability"."buffer_minutes" between 0 and 60),
	CONSTRAINT "staff_availability_notice_check" CHECK ("staff_availability"."notice_hours" between 0 and 168),
	CONSTRAINT "staff_availability_horizon_check" CHECK ("staff_availability"."horizon_days" between 1 and 90),
	CONSTRAINT "staff_availability_time_zone_length" CHECK (char_length("staff_availability"."time_zone") between 1 and 64)
);
--> statement-breakpoint
ALTER TABLE "staff_availability" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "staff_time_off" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"agency_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"date_from" date NOT NULL,
	"date_to" date NOT NULL,
	"label" text,
	CONSTRAINT "staff_time_off_agency_id_id_key" UNIQUE("agency_id","id"),
	CONSTRAINT "staff_time_off_dates_check" CHECK ("staff_time_off"."date_to" >= "staff_time_off"."date_from"),
	CONSTRAINT "staff_time_off_label_length" CHECK (char_length("staff_time_off"."label") <= 120)
);
--> statement-breakpoint
ALTER TABLE "staff_time_off" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "booking_request_links" ADD CONSTRAINT "booking_request_links_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "booking_request_links" ADD CONSTRAINT "booking_request_links_request_fk" FOREIGN KEY ("agency_id","booking_request_id") REFERENCES "public"."booking_requests"("agency_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "booking_request_links" ADD CONSTRAINT "booking_request_links_user_fk" FOREIGN KEY ("agency_id","user_id") REFERENCES "public"."users"("agency_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "booking_requests" ADD CONSTRAINT "booking_requests_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "booking_requests" ADD CONSTRAINT "booking_requests_host_fk" FOREIGN KEY ("agency_id","host_user_id") REFERENCES "public"."users"("agency_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "booking_requests" ADD CONSTRAINT "booking_requests_client_fk" FOREIGN KEY ("agency_id","client_account_id") REFERENCES "public"."client_accounts"("agency_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "meetings" ADD CONSTRAINT "meetings_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "meetings" ADD CONSTRAINT "meetings_client_fk" FOREIGN KEY ("agency_id","client_account_id") REFERENCES "public"."client_accounts"("agency_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "staff_availability" ADD CONSTRAINT "staff_availability_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "staff_availability" ADD CONSTRAINT "staff_availability_user_fk" FOREIGN KEY ("agency_id","user_id") REFERENCES "public"."users"("agency_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "staff_time_off" ADD CONSTRAINT "staff_time_off_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "staff_time_off" ADD CONSTRAINT "staff_time_off_user_fk" FOREIGN KEY ("agency_id","user_id") REFERENCES "public"."users"("agency_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "booking_request_links_agency_id_idx" ON "booking_request_links" USING btree ("agency_id");--> statement-breakpoint
CREATE INDEX "booking_request_links_request_idx" ON "booking_request_links" USING btree ("agency_id","booking_request_id");--> statement-breakpoint
CREATE UNIQUE INDEX "booking_request_links_token_key" ON "booking_request_links" USING btree ("agency_id","token_hash");--> statement-breakpoint
CREATE INDEX "booking_requests_agency_id_idx" ON "booking_requests" USING btree ("agency_id");--> statement-breakpoint
CREATE INDEX "booking_requests_host_idx" ON "booking_requests" USING btree ("agency_id","host_user_id","status");--> statement-breakpoint
CREATE INDEX "booking_requests_client_idx" ON "booking_requests" USING btree ("agency_id","client_account_id","status");--> statement-breakpoint
CREATE INDEX "meetings_agency_id_idx" ON "meetings" USING btree ("agency_id");--> statement-breakpoint
CREATE INDEX "meetings_client_idx" ON "meetings" USING btree ("agency_id","client_account_id","starts_at");--> statement-breakpoint
CREATE INDEX "meetings_host_idx" ON "meetings" USING btree ("agency_id","host_user_id","starts_at");--> statement-breakpoint
CREATE INDEX "staff_time_off_agency_id_idx" ON "staff_time_off" USING btree ("agency_id");--> statement-breakpoint
CREATE INDEX "staff_time_off_user_idx" ON "staff_time_off" USING btree ("agency_id","user_id","date_from");--> statement-breakpoint
CREATE POLICY "tenant_isolation" ON "booking_request_links" AS PERMISSIVE FOR ALL TO public USING ("booking_request_links"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid) WITH CHECK ("booking_request_links"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "tenant_isolation" ON "booking_requests" AS PERMISSIVE FOR ALL TO public USING ("booking_requests"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid) WITH CHECK ("booking_requests"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "tenant_isolation" ON "meetings" AS PERMISSIVE FOR ALL TO public USING ("meetings"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid) WITH CHECK ("meetings"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "tenant_isolation" ON "staff_availability" AS PERMISSIVE FOR ALL TO public USING ("staff_availability"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid) WITH CHECK ("staff_availability"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "tenant_isolation" ON "staff_time_off" AS PERMISSIVE FOR ALL TO public USING ("staff_time_off"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid) WITH CHECK ("staff_time_off"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid);