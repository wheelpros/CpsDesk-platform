ALTER TABLE demo_links FORCE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE demo_copies FORCE ROW LEVEL SECURITY;--> statement-breakpoint
-- The API asks for a copy to be made or removed; only the demo keeper, as cps_owner, does it.
REVOKE UPDATE, DELETE, TRUNCATE ON demo_links FROM cps_app;--> statement-breakpoint
GRANT UPDATE (opened_at, ends_at, stopped_at, last_used_at, delete_requested_at) ON demo_links TO cps_app;--> statement-breakpoint
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON demo_copies FROM cps_app;--> statement-breakpoint
GRANT UPDATE (ends_at, last_used_at, added, deleted) ON demo_copies TO cps_app;
