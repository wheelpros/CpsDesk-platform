ALTER TABLE oauth_grants FORCE ROW LEVEL SECURITY;--> statement-breakpoint
REVOKE UPDATE, DELETE ON oauth_grants FROM cps_app;--> statement-breakpoint
GRANT UPDATE (revoked_at) ON oauth_grants TO cps_app;--> statement-breakpoint
-- Consent is immutable. Even a repeated disconnect cannot change the original revocation time.
CREATE POLICY revoke_once ON oauth_grants AS RESTRICTIVE FOR UPDATE TO cps_app
  USING (revoked_at IS NULL) WITH CHECK (revoked_at IS NOT NULL);