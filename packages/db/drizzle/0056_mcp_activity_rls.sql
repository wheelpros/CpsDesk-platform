ALTER TABLE mcp_tool_calls FORCE ROW LEVEL SECURITY;--> statement-breakpoint
REVOKE UPDATE, DELETE ON mcp_tool_calls FROM cps_app;--> statement-breakpoint
CREATE FUNCTION prune_mcp_calls() RETURNS integer
LANGUAGE sql VOLATILE SECURITY DEFINER SET search_path = public, pg_temp AS $$
 WITH gone AS (
 DELETE FROM mcp_tool_calls WHERE id IN (
 SELECT id FROM mcp_tool_calls WHERE agency_id = nullif(current_setting('app.agency_id', true), '')::uuid
 AND created_at < now() - interval '12 months'
 ORDER BY created_at LIMIT 5000
 ) RETURNING 1
 ) SELECT count(*)::integer FROM gone
$$;--> statement-breakpoint
REVOKE ALL ON FUNCTION prune_mcp_calls() FROM PUBLIC;--> statement-breakpoint
GRANT EXECUTE ON FUNCTION prune_mcp_calls() TO cps_app;