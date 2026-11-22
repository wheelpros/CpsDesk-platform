#!/bin/sh
# Two roles, kept in step with packages/db/src/roles.ts (rolesSql):
#   cps_owner  owns the schema and runs migrations
#   cps_app    the API's runtime login; row-level security always applies to it
set -e
psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" <<SQL
CREATE ROLE cps_owner LOGIN PASSWORD '${CPS_OWNER_PASSWORD}' NOBYPASSRLS;
CREATE ROLE cps_app LOGIN PASSWORD '${CPS_APP_PASSWORD}' NOBYPASSRLS;
GRANT CONNECT, CREATE, TEMPORARY ON DATABASE ${POSTGRES_DB} TO cps_owner;
GRANT CONNECT ON DATABASE ${POSTGRES_DB} TO cps_app;
ALTER SCHEMA public OWNER TO cps_owner;
SQL
