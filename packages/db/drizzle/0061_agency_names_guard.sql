-- The names agencies already have. Agencies made before this rule keep theirs,
-- "portal" and "demo" included: reserved names are refused in code, not here.
INSERT INTO "platform"."agency_names" ("subdomain", "agency_id", "created_at")
SELECT "subdomain", "id", "created_at" FROM "agencies";--> statement-breakpoint

-- Records every name as an agency takes it, and refuses one that has ever been
-- another agency's. An agency may go back to a name it had before.
CREATE FUNCTION "platform"."claim_agency_name"()
RETURNS trigger
LANGUAGE plpgsql SET search_path = platform, pg_temp
AS $$
BEGIN
  INSERT INTO platform.agency_names (subdomain, agency_id)
  VALUES (NEW.subdomain, NEW.id)
  ON CONFLICT (subdomain) DO NOTHING;

  IF NOT EXISTS (
    SELECT 1 FROM platform.agency_names n
    WHERE n.subdomain = NEW.subdomain AND n.agency_id = NEW.id
  ) THEN
    RAISE unique_violation
      USING MESSAGE = 'this subdomain belongs, or used to belong, to another agency',
            CONSTRAINT = 'agency_names_pkey';
  END IF;
  RETURN NULL;
END
$$;--> statement-breakpoint
REVOKE ALL ON FUNCTION "platform"."claim_agency_name"() FROM PUBLIC;--> statement-breakpoint
CREATE TRIGGER "agencies_claim_name"
AFTER INSERT OR UPDATE OF "subdomain" ON "agencies"
FOR EACH ROW EXECUTE FUNCTION "platform"."claim_agency_name"();
