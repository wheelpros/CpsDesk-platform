-- Run once as the owner of a dedicated, empty gateway database.
BEGIN;
CREATE SCHEMA connect;
CREATE TABLE connect.agencies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text UNIQUE NOT NULL CHECK (slug ~ '^[a-z0-9][a-z0-9-]{0,62}$'),
  name text NOT NULL CHECK (length(name) BETWEEN 1 AND 120),
  host text UNIQUE NOT NULL CHECK (host = lower(host) AND length(host) <= 253),
  enabled boolean NOT NULL DEFAULT true,
  revision integer NOT NULL DEFAULT 1
);
GRANT USAGE ON SCHEMA connect TO connect_app;
GRANT SELECT ON connect.agencies TO connect_app;
COMMIT;
