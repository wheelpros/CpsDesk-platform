ALTER TABLE "agency_logos" FORCE ROW LEVEL SECURITY;--> statement-breakpoint

-- The host lookup also hands back the brand colour, so the shell can paint
-- itself from the one request it already makes.
DROP FUNCTION agency_by_subdomain(text);--> statement-breakpoint
CREATE FUNCTION agency_by_subdomain(p_subdomain text)
RETURNS TABLE (id uuid, subdomain text, name text, name_ar text, default_locale text, brand_color text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp
AS $$
  SELECT a.id, a.subdomain, a.name, a.name_ar, a.default_locale, a.brand_color
  FROM agencies a
  WHERE a.subdomain = lower(p_subdomain) AND a.status = 'active'
$$;--> statement-breakpoint
REVOKE ALL ON FUNCTION agency_by_subdomain(text) FROM PUBLIC;--> statement-breakpoint
GRANT EXECUTE ON FUNCTION agency_by_subdomain(text) TO cps_app;
