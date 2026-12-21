BEGIN;
CREATE TABLE connect.connections(
 agency_id uuid NOT NULL REFERENCES connect.agencies(id) ON DELETE CASCADE,
 id uuid NOT NULL DEFAULT gen_random_uuid(),
 revision integer NOT NULL,
 app text NOT NULL CHECK(app IN ('claude','chatgpt')),
 generation integer NOT NULL DEFAULT 1,
 credentials text NOT NULL,
 access_until timestamptz NOT NULL,
 expires_at timestamptz NOT NULL DEFAULT now()+interval '14 days',
 PRIMARY KEY(agency_id,id)
);
CREATE INDEX connections_expiry ON connect.connections(agency_id,expires_at);
ALTER TABLE connect.connections ENABLE ROW LEVEL SECURITY;
ALTER TABLE connect.connections FORCE ROW LEVEL SECURITY;
CREATE POLICY connection_scope ON connect.connections
 USING(agency_id=nullif(current_setting('app.agency_id',true),'')::uuid)
 WITH CHECK(agency_id=nullif(current_setting('app.agency_id',true),'')::uuid);
GRANT SELECT,INSERT,DELETE,UPDATE(generation,credentials,access_until) ON connect.connections TO connect_app;
COMMIT;
