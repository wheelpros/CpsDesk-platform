/*
 * The two database roles. Production and docker compose create them once
 * (docker/postgres/init/00-roles.sh mirrors this); tests call it on a fresh
 * container. Neither role can bypass row-level security.
 */
export function rolesSql(database: string, ownerPassword: string, appPassword: string): string {
  const lit = (v: string) => `'${v.replace(/'/g, "''")}'`;
  const ident = (v: string) => `"${v.replace(/"/g, '""')}"`;
  return `
    CREATE ROLE cps_owner LOGIN PASSWORD ${lit(ownerPassword)} NOBYPASSRLS;
    CREATE ROLE cps_app LOGIN PASSWORD ${lit(appPassword)} NOBYPASSRLS;
    GRANT CONNECT, CREATE, TEMPORARY ON DATABASE ${ident(database)} TO cps_owner;
    GRANT CONNECT ON DATABASE ${ident(database)} TO cps_app;
    ALTER SCHEMA public OWNER TO cps_owner;
  `;
}
