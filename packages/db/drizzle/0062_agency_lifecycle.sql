-- Where an agency went when a visitor opens one of its old names. The API's
-- role can't read the platform schema, so it gets this one answer: the present
-- name of the single active agency that used to be called this.
CREATE FUNCTION agency_moved_to(p_subdomain text)
RETURNS text
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp
AS $$
  SELECT a.subdomain
  FROM platform.agency_names n
  JOIN public.agencies a ON a.id = n.agency_id
  WHERE n.subdomain = lower(p_subdomain)
    AND a.subdomain <> n.subdomain
    AND a.status = 'active'
$$;--> statement-breakpoint
REVOKE ALL ON FUNCTION agency_moved_to(text) FROM PUBLIC;--> statement-breakpoint
GRANT EXECUTE ON FUNCTION agency_moved_to(text) TO cps_app;
