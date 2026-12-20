ALTER TABLE "chats" DROP CONSTRAINT "chats_sides_check";--> statement-breakpoint
DROP INDEX "users_client_account_idx";--> statement-breakpoint
DROP INDEX "chats_client_key";--> statement-breakpoint
ALTER TABLE "chats" ADD COLUMN "client_user_id" uuid;--> statement-breakpoint
CREATE INDEX "chats_client_member_idx" ON "chats" USING btree ("agency_id","client_user_id");--> statement-breakpoint
-- The owner of each company is the existing participant. Include suspended
-- agencies and run each update under forced RLS before creating the new key.
DO $$
DECLARE
  tenant uuid;
  previous_tenant text := current_setting('app.agency_id', true);
BEGIN
  FOR tenant IN SELECT id FROM agencies LOOP
    PERFORM set_config('app.agency_id', tenant::text, true);
    UPDATE chats c SET client_user_id = a.owner_user_id
    FROM client_accounts a
    WHERE c.agency_id = tenant AND a.agency_id = c.agency_id
      AND c.kind = 'client' AND a.id = c.client_account_id;
    IF EXISTS (SELECT 1 FROM chats WHERE kind = 'client' AND client_user_id IS NULL) THEN
      RAISE EXCEPTION 'Client conversation without an owner';
    END IF;
  END LOOP;
  PERFORM set_config('app.agency_id', coalesce(previous_tenant, ''), true);
END
$$;--> statement-breakpoint
CREATE UNIQUE INDEX "chats_client_key" ON "chats" USING btree ("agency_id","client_account_id","client_user_id","staff_user_id") WHERE "chats"."kind" = 'client' and "chats"."client_user_id" is not null;--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_agency_client_id_key" UNIQUE("agency_id","client_account_id","id");--> statement-breakpoint
ALTER TABLE "chats" ADD CONSTRAINT "chats_sides_check" CHECK (("chats"."kind" = 'staff' and "chats"."peer_user_id" is not null and "chats"."client_account_id" is null and "chats"."client_user_id" is null and "chats"."staff_user_id" < "chats"."peer_user_id")
       or ("chats"."kind" = 'client' and "chats"."peer_user_id" is null and "chats"."client_account_id" is not null));
