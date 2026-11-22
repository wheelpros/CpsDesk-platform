CREATE TABLE "role_permissions" (
	"agency_id" uuid NOT NULL,
	"role" text NOT NULL,
	"permission" text NOT NULL,
	"allowed" boolean NOT NULL,
	"updated_by" uuid,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "role_permissions_agency_id_role_permission_pk" PRIMARY KEY("agency_id","role","permission"),
	CONSTRAINT "role_permissions_role_check" CHECK ("role_permissions"."role" in ('admin', 'super_admin', 'account_manager'))
);
--> statement-breakpoint
ALTER TABLE "role_permissions" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "user_permission_overrides" (
	"agency_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"permission" text NOT NULL,
	"allowed" boolean NOT NULL,
	"updated_by" uuid,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "user_permission_overrides_agency_id_user_id_permission_pk" PRIMARY KEY("agency_id","user_id","permission")
);
--> statement-breakpoint
ALTER TABLE "user_permission_overrides" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "role" text;--> statement-breakpoint
ALTER TABLE "role_permissions" ADD CONSTRAINT "role_permissions_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_permission_overrides" ADD CONSTRAINT "user_permission_overrides_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_permission_overrides" ADD CONSTRAINT "user_permission_overrides_user_fk" FOREIGN KEY ("agency_id","user_id") REFERENCES "public"."users"("agency_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "role_permissions_agency_id_idx" ON "role_permissions" USING btree ("agency_id");--> statement-breakpoint
CREATE INDEX "user_permission_overrides_agency_id_idx" ON "user_permission_overrides" USING btree ("agency_id");--> statement-breakpoint
CREATE UNIQUE INDEX "users_one_director_key" ON "users" USING btree ("agency_id") WHERE "users"."role" = 'director';--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_role_check" CHECK (("users"."kind" = 'client' and "users"."role" is null) or ("users"."kind" = 'staff' and "users"."role" is not null and "users"."role" in ('director', 'admin', 'super_admin', 'account_manager')));--> statement-breakpoint
CREATE POLICY "tenant_isolation" ON "role_permissions" AS PERMISSIVE FOR ALL TO public USING ("role_permissions"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid) WITH CHECK ("role_permissions"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "tenant_isolation" ON "user_permission_overrides" AS PERMISSIVE FOR ALL TO public USING ("user_permission_overrides"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid) WITH CHECK ("user_permission_overrides"."agency_id" = nullif(current_setting('app.agency_id', true), '')::uuid);