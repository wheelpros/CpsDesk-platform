-- Row-level security applies to the table owner too, so a seed or a
-- migration can't read across agencies by accident. agencies stays unforced:
-- the owner-run agency_by_subdomain() below reads it before an agency is known.
ALTER TABLE "users" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "client_accounts" FORCE ROW LEVEL SECURITY;--> statement-breakpoint

-- Host-to-agency lookup: only the public fields of one active agency.
CREATE FUNCTION agency_by_subdomain(p_subdomain text)
RETURNS TABLE (id uuid, subdomain text, name text, name_ar text, default_locale text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp
AS $$
  SELECT a.id, a.subdomain, a.name, a.name_ar, a.default_locale
  FROM agencies a
  WHERE a.subdomain = lower(p_subdomain) AND a.status = 'active'
$$;--> statement-breakpoint
REVOKE ALL ON FUNCTION agency_by_subdomain(text) FROM PUBLIC;--> statement-breakpoint
GRANT EXECUTE ON FUNCTION agency_by_subdomain(text) TO cps_app;--> statement-breakpoint

-- The runtime role reads and writes rows, never the schema.
GRANT USAGE ON SCHEMA public TO cps_app;--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO cps_app;--> statement-breakpoint
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO cps_app;--> statement-breakpoint
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT USAGE, SELECT ON SEQUENCES TO cps_app;--> statement-breakpoint
-- Agencies are provisioned by the platform owner, not through the API.
REVOKE INSERT, UPDATE, DELETE ON agencies FROM cps_app;
