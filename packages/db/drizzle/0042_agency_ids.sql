-- Every active agency's id, for work that visits each agency in turn (such as
-- clearing old notifications). The API's role can't read agencies directly.
CREATE FUNCTION active_agency_ids()
RETURNS TABLE (id uuid)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp
AS $$
  SELECT a.id FROM agencies a WHERE a.status = 'active'
$$;--> statement-breakpoint
REVOKE ALL ON FUNCTION active_agency_ids() FROM PUBLIC;--> statement-breakpoint
GRANT EXECUTE ON FUNCTION active_agency_ids() TO cps_app;
