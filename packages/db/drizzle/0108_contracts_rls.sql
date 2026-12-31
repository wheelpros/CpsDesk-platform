ALTER TABLE "contracts" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "contract_signatures" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "contract_events" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "contract_templates" FORCE ROW LEVEL SECURITY;--> statement-breakpoint

-- A client's signer who leaves takes nothing with them: the client's owner can
-- sign instead. Drizzle can't say SET NULL for one column of a composite key.
ALTER TABLE "contracts" ADD CONSTRAINT "contracts_client_signer_fk"
  FOREIGN KEY ("agency_id", "client_signer_user_id")
  REFERENCES "users" ("agency_id", "id") ON DELETE SET NULL ("client_signer_user_id");--> statement-breakpoint

-- When a staff account is deleted its contracts go to the Director, and so do
-- the signatures it still owes, so none is stranded waiting for someone gone.
CREATE FUNCTION contracts_hand_over() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  director uuid;
BEGIN
  SELECT id INTO director FROM users
    WHERE agency_id = OLD.agency_id AND role = 'director' AND id <> OLD.id;
  IF director IS NOT NULL THEN
    UPDATE contracts SET author_user_id = director
      WHERE agency_id = OLD.agency_id AND author_user_id = OLD.id;
    UPDATE contracts SET staff_signer_user_id = director
      WHERE agency_id = OLD.agency_id AND staff_signer_user_id = OLD.id;
  END IF;
  RETURN OLD;
END
$$;--> statement-breakpoint
CREATE TRIGGER contracts_hand_over BEFORE DELETE ON "users"
  FOR EACH ROW WHEN (OLD.kind = 'staff') EXECUTE FUNCTION contracts_hand_over();
