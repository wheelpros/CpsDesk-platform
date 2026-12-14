ALTER TABLE oauth_clients FORCE ROW LEVEL SECURITY;--> statement-breakpoint
REVOKE ALL ON oauth_clients FROM cps_app;--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE (status, revoked_at, last_used_at, validated_at)
  ON oauth_clients TO cps_app;--> statement-breakpoint
CREATE POLICY new_registration ON oauth_clients AS RESTRICTIVE FOR INSERT TO cps_app
  WITH CHECK (status = 'active' AND last_used_at IS NULL);--> statement-breakpoint
-- Revocation is terminal. A suspended registration can only be retired.
CREATE POLICY not_revoked ON oauth_clients AS RESTRICTIVE FOR UPDATE TO cps_app
  USING (revoked_at IS NULL) WITH CHECK (true);--> statement-breakpoint
CREATE FUNCTION check_oauth_client_transition() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF OLD.status = 'revoked'
    OR (OLD.status = 'suspended' AND NEW.status <> 'revoked')
    OR NEW.validated_at < OLD.validated_at
    OR (OLD.last_used_at IS NOT NULL AND
        (NEW.last_used_at IS NULL OR NEW.last_used_at < OLD.last_used_at)) THEN
    RAISE EXCEPTION 'Invalid OAuth client transition';
  END IF;
  RETURN NEW;
END;
$$;--> statement-breakpoint
CREATE TRIGGER oauth_client_transition BEFORE UPDATE ON oauth_clients
  FOR EACH ROW EXECUTE FUNCTION check_oauth_client_transition();
