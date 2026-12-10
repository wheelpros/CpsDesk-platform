-- Rows written before the snapshot columns existed take today's names, so
-- Tracking reads them like new ones. Forced RLS would hide every row from
-- the owner, so it is lifted for the backfill only.
ALTER TABLE "audit_events" NO FORCE ROW LEVEL SECURITY;--> statement-breakpoint
UPDATE "audit_events" e SET
  "actor_name" = u."name",
  "actor_role" = CASE WHEN u."kind" = 'client' THEN 'client' ELSE u."role" END,
  "actor_company" = CASE WHEN u."kind" = 'client' THEN ca."name" END
FROM "users" u
LEFT JOIN "client_accounts" ca ON ca."agency_id" = u."agency_id" AND ca."id" = u."client_account_id"
WHERE u."agency_id" = e."agency_id" AND u."id" = e."actor_user_id";--> statement-breakpoint
UPDATE "audit_events" SET "target_label" = COALESCE(
  "after" ->> 'title', "before" ->> 'title',
  "after" ->> 'topic', "before" ->> 'topic',
  "after" ->> 'name', "before" ->> 'name',
  "after" ->> 'company', "before" ->> 'company'
);--> statement-breakpoint
UPDATE "audit_events" SET "client_account_id" = "target_id"::uuid
WHERE "target_type" = 'client_account';--> statement-breakpoint
UPDATE "audit_events" e SET "client_account_id" = u."client_account_id"
FROM "users" u
WHERE e."client_account_id" IS NULL AND u."kind" = 'client'
  AND u."agency_id" = e."agency_id" AND u."id" = e."actor_user_id";--> statement-breakpoint
ALTER TABLE "audit_events" FORCE ROW LEVEL SECURITY;--> statement-breakpoint

-- The API can't delete audit rows. This removes only rows past the 12 months
-- Tracking keeps, for the agency set on the transaction (RLS still applies),
-- a batch at a time; it answers how many went.
CREATE FUNCTION prune_audit_events()
RETURNS integer
LANGUAGE sql VOLATILE SECURITY DEFINER SET search_path = public, pg_temp
AS $$
  WITH old AS (
    SELECT id FROM audit_events
    WHERE created_at < now() - interval '12 months'
    ORDER BY created_at
    LIMIT 5000
  ), gone AS (
    DELETE FROM audit_events e USING old WHERE e.id = old.id RETURNING 1
  )
  SELECT count(*)::integer FROM gone
$$;--> statement-breakpoint
REVOKE ALL ON FUNCTION prune_audit_events() FROM PUBLIC;--> statement-breakpoint
GRANT EXECUTE ON FUNCTION prune_audit_events() TO cps_app;
