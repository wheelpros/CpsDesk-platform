ALTER TABLE "users" DROP CONSTRAINT "users_phone_length";--> statement-breakpoint
ALTER TABLE "users" DROP CONSTRAINT "users_whatsapp_length";--> statement-breakpoint
ALTER TABLE "client_accounts" ADD COLUMN "phone" text;--> statement-breakpoint
ALTER TABLE "client_accounts" ADD COLUMN "whatsapp" text;--> statement-breakpoint
-- Only the original seed values are known to be company contacts. Refuse to
-- drop any other numbers, including edited demo profiles, without a data decision.
DO $$
DECLARE
  agency record;
  moved integer;
  previous text := coalesce(current_setting('app.agency_id', true), '');
BEGIN
  FOR agency IN SELECT id, subdomain FROM agencies LOOP
    PERFORM set_config('app.agency_id', agency.id::text, true);
    UPDATE client_accounts c
    SET phone = u.phone, whatsapp = u.whatsapp
    FROM users u JOIN (VALUES
      ('acme', 'client@acme.test', '+44 20 7946 0000', '+44 7700 900000'),
      ('demo', 'client@demo.test', '+966 55 210 4471', '+966 55 210 4471'),
      ('demo', 'lumen@demo.test', '+966 55 318 2290', NULL),
      ('demo', 'cedar@demo.test', '+966 55 402 7718', NULL),
      ('demo', 'nile@demo.test', NULL, '+966 55 515 3304')
    ) AS seed(site, email, phone, whatsapp)
    ON u.email = seed.email AND seed.site = agency.subdomain
      AND u.phone IS NOT DISTINCT FROM seed.phone
      AND u.whatsapp IS NOT DISTINCT FROM seed.whatsapp
    WHERE c.agency_id = agency.id AND u.agency_id = c.agency_id
      AND u.kind = 'client' AND c.owner_user_id = u.id AND u.client_account_id = c.id;
    GET DIAGNOSTICS moved = ROW_COUNT;
    IF moved <> (SELECT count(*) FROM users WHERE agency_id = agency.id
                  AND (phone IS NOT NULL OR whatsapp IS NOT NULL)) THEN
      RAISE EXCEPTION 'Personal contacts require review before removing user contact columns';
    END IF;
  END LOOP;
  PERFORM set_config('app.agency_id', previous, true);
END $$;--> statement-breakpoint
ALTER TABLE "users" DROP COLUMN "phone";--> statement-breakpoint
ALTER TABLE "users" DROP COLUMN "whatsapp";--> statement-breakpoint
ALTER TABLE "client_accounts" ADD CONSTRAINT "client_accounts_phone_length" CHECK (char_length("client_accounts"."phone") <= 40);--> statement-breakpoint
ALTER TABLE "client_accounts" ADD CONSTRAINT "client_accounts_whatsapp_length" CHECK (char_length("client_accounts"."whatsapp") <= 40);