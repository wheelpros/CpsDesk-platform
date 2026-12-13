ALTER TABLE connected_app_policies FORCE ROW LEVEL SECURITY;--> statement-breakpoint
-- A policy is switched off, never removed, so its revision can't start again.
REVOKE DELETE ON connected_app_policies FROM cps_app;--> statement-breakpoint
-- Suspension happens outside the API, so the database closes every connection itself.
-- Otherwise reactivating the agency would bring the old approvals back.
CREATE FUNCTION close_connected_apps() RETURNS trigger
  LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  previous text := coalesce(current_setting('app.agency_id', true), '');
BEGIN
  PERFORM set_config('app.agency_id', NEW.id::text, true);
  UPDATE connected_app_policies
     SET staff_enabled = false, revision = revision + 1, updated_at = now()
   WHERE agency_id = NEW.id;
  UPDATE oauth_grants SET revoked_at = now() WHERE agency_id = NEW.id AND revoked_at IS NULL;
  PERFORM set_config('app.agency_id', previous, true);
  RETURN NEW;
END $$;--> statement-breakpoint
CREATE TRIGGER agencies_close_connected_apps
  AFTER UPDATE OF status ON agencies
  FOR EACH ROW WHEN (OLD.status = 'active' AND NEW.status = 'suspended')
  EXECUTE FUNCTION close_connected_apps();
