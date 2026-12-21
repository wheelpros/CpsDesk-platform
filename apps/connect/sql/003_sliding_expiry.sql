BEGIN;
-- Forced row security also hides rows from the owner, so lift it while backfilling.
ALTER TABLE connect.connections NO FORCE ROW LEVEL SECURITY;
ALTER TABLE connect.connections ADD COLUMN created_at timestamptz;
UPDATE connect.connections SET created_at=expires_at-interval '14 days';
ALTER TABLE connect.connections
 ALTER COLUMN created_at SET DEFAULT now(),
 ALTER COLUMN created_at SET NOT NULL;
ALTER TABLE connect.connections FORCE ROW LEVEL SECURITY;
GRANT UPDATE(expires_at) ON connect.connections TO connect_app;
COMMIT;
