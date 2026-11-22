CREATE TABLE "client_notes" (
	"agency_id" uuid NOT NULL,
	"client_account_id" uuid NOT NULL,
	"author_user_id" uuid NOT NULL,
	"body" text NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "client_notes_agency_id_client_account_id_author_user_id_pk" PRIMARY KEY("agency_id","client_account_id","author_user_id"),
	CONSTRAINT "client_notes_body_length" CHECK (char_length("client_notes"."body") <= 5000)
);
--> statement-breakpoint
ALTER TABLE "client_notes" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "client_staff" (
	"agency_id" uuid NOT NULL,
	"client_account_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"added_by" uuid,
	"added_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "client_staff_agency_id_client_account_id_user_id_pk" PRIMARY KEY("agency_id","client_account_id","user_id")
);
--> statement-breakpoint
ALTER TABLE "client_staff" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "user_photos" (
	"agency_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"content_type" text NOT NULL,
	"content" "bytea" NOT NULL,
	"sha256" text NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "user_photos_agency_id_user_id_pk" PRIMARY KEY("agency_id","user_id"),
	CONSTRAINT "user_photos_content_type_check" CHECK ("user_photos"."content_type" in ('image/png', 'image/jpeg', 'image/webp')),
	CONSTRAINT "user_photos_size_check" CHECK (octet_length("user_photos"."content") <= 1048576)
);
--> statement-breakpoint
ALTER TABLE "user_photos" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "client_accounts" ADD COLUMN "owner_user_id" uuid;--> statement-breakpoint
ALTER TABLE "client_accounts" ADD COLUMN "website" text;--> statement-breakpoint
ALTER TABLE "client_accounts" ADD COLUMN "description" text;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "client_account_id" uuid;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "phone" text;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "whatsapp" text;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "reports_to" uuid;--> statement-breakpoint
ALTER TABLE "client_notes" ADD CONSTRAINT "client_notes_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "client_notes" ADD CONSTRAINT "client_notes_client_fk" FOREIGN KEY ("agency_id","client_account_id") REFERENCES "public"."client_accounts"("agency_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "client_notes" ADD CONSTRAINT "client_notes_author_fk" FOREIGN KEY ("agency_id","author_user_id") REFERENCES "public"."users"("agency_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "client_staff" ADD CONSTRAINT "client_staff_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "client_staff" ADD CONSTRAINT "client_staff_client_fk" FOREIGN KEY ("agency_id","client_account_id") REFERENCES "public"."client_accounts"("agency_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "client_staff" ADD CONSTRAINT "client_staff_user_fk" FOREIGN KEY ("agency_id","user_id") REFERENCES "public"."users"("agency_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_photos" ADD CONSTRAINT "user_photos_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_photos" ADD CONSTRAINT "user_photos_user_fk" FOREIGN KEY ("agency_id","user_id") REFERENCES "public"."users"("agency_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "client_staff_user_idx" ON "client_staff" USING btree ("agency_id","user_id");--> statement-breakpoint
ALTER TABLE "client_accounts" ADD CONSTRAINT "client_accounts_owner_fk" FOREIGN KEY ("agency_id","owner_user_id") REFERENCES "public"."users"("agency_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_client_account_fk" FOREIGN KEY ("agency_id","client_account_id") REFERENCES "public"."client_accounts"("agency_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "client_accounts_owner_key" ON "client_accounts" USING btree ("agency_id","owner_user_id");--> statement-breakpoint
CREATE INDEX "users_client_account_idx" ON "users" USING btree ("agency_id","client_account_id");--> statement-breakpoint
ALTER TABLE "client_accounts" ADD CONSTRAINT "client_accounts_name_length" CHECK (char_length("client_accounts"."name") between 1 and 150);--> statement-breakpoint
ALTER TABLE "client_accounts" ADD CONSTRAINT "client_accounts_website_length" CHECK (char_length("client_accounts"."website") <= 300);--> statement-breakpoint
ALTER TABLE "client_accounts" ADD CONSTRAINT "client_accounts_description_length" CHECK (char_length("client_accounts"."description") <= 2000);--> statement-breakpoint
-- Client people from before accounts had owners each get an account of their
-- own, named after them, so the check below holds. Row-level security is lifted
-- for the owner while this runs, since no agency is set in a migration.
ALTER TABLE "users" NO FORCE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "client_accounts" NO FORCE ROW LEVEL SECURITY;--> statement-breakpoint
WITH orphan AS (
  SELECT id, agency_id, left(name, 150) AS name FROM users
  WHERE kind = 'client' AND client_account_id IS NULL
), made AS (
  INSERT INTO client_accounts (agency_id, name, owner_user_id)
  SELECT agency_id, name, id FROM orphan
  RETURNING id, owner_user_id
)
UPDATE users SET client_account_id = made.id FROM made WHERE users.id = made.owner_user_id;--> statement-breakpoint
ALTER TABLE "users" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "client_accounts" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_client_account_check" CHECK (("users"."kind" = 'client') = ("users"."client_account_id" is not null));--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_reports_to_check" CHECK ("users"."reports_to" is null or "users"."kind" = 'staff');--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_phone_length" CHECK (char_length("users"."phone") <= 40);--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_whatsapp_length" CHECK (char_length("users"."whatsapp") <= 40);--> statement-breakpoint
CREATE POLICY "tenant_isolation" ON "client_notes" AS PERMISSIVE FOR ALL TO public USING ("client_notes"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid) WITH CHECK ("client_notes"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "tenant_isolation" ON "client_staff" AS PERMISSIVE FOR ALL TO public USING ("client_staff"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid) WITH CHECK ("client_staff"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "tenant_isolation" ON "user_photos" AS PERMISSIVE FOR ALL TO public USING ("user_photos"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid) WITH CHECK ("user_photos"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid);