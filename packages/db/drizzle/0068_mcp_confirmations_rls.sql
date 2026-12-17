ALTER TABLE mcp_confirmations FORCE ROW LEVEL SECURITY;--> statement-breakpoint
REVOKE UPDATE, TRUNCATE ON mcp_confirmations FROM cps_app;--> statement-breakpoint
GRANT SELECT, INSERT, DELETE, UPDATE (claimed_at, details, result) ON mcp_confirmations TO cps_app;
