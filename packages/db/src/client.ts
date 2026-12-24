import { afterCommit, changeTransaction, inChange } from "./change";
export { afterCommit };
import { and, eq, sql } from "drizzle-orm";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import pg from "pg";
import * as schema from "./schema";
import type { DbLocale } from "./schema/core/locales";

export type Db = NodePgDatabase<typeof schema>;
/** A transaction with the agency already set. The only handle repositories get. */
export type TenantTx = Parameters<Parameters<Db["transaction"]>[0]>[0];

export function createDb(connectionString: string, max = 10): { db: Db; pool: pg.Pool } {
  const pool = new pg.Pool({ connectionString, max });
  return { db: drizzle(pool, { schema }), pool };
}

/**
 * Runs fn in a transaction scoped to one agency. set_config(..., true) is
 * local to the transaction, so a pooled connection never carries an agency
 * into the next request. Row-level security reads the same setting.
 */
export async function withTenant<T>(
  db: Db,
  agencyId: string,
  fn: (tx: TenantTx) => Promise<T>,
  limits?: { statementMs: number; lockMs: number },
  isolation?: "serializable",
): Promise<T> {
  if (!/^[0-9a-f-]{36}$/i.test(agencyId)) throw new Error("withTenant: invalid agency id");
  if (limits && Object.values(limits).some((ms) => !Number.isSafeInteger(ms) || ms <= 0))
    throw new Error("withTenant: invalid timeout");
  const active = changeTransaction(db, agencyId);
  if (active) return fn(active);
  return db.transaction(
    async (tx) => {
      const settings = limits
        ? sql`, set_config('statement_timeout', ${String(limits.statementMs)}, true),
              set_config('lock_timeout', ${String(limits.lockMs)}, true)`
        : sql``;
      await tx.execute(sql`select set_config('app.agency_id', ${agencyId}, true)${settings}`);
      return fn(tx);
    },
    isolation ? { isolationLevel: isolation } : undefined,
  );
}

export interface AgencyRow {
  id: string;
  subdomain: string;
  name: string;
  nameAr: string | null;
  defaultLocale: DbLocale;
  timeZone: string;
  brandColor: string | null;
}

/** One active agency by id, for work that starts without a request. A suspended one gets none. */
export async function activeAgencyById(db: Db, agencyId: string): Promise<AgencyRow | null> {
  const { agencies } = schema;
  const [row] = await withTenant(db, agencyId, (tx) =>
    tx
      .select({
        id: agencies.id,
        subdomain: agencies.subdomain,
        name: agencies.name,
        nameAr: agencies.nameAr,
        defaultLocale: agencies.defaultLocale,
        timeZone: agencies.timeZone,
        brandColor: agencies.brandColor,
      })
      .from(agencies)
      .where(and(eq(agencies.id, agencyId), eq(agencies.status, "active"))),
  );
  return row ?? null;
}

/** Every active agency, for work that visits each in turn. */
export async function activeAgencyIds(db: Db): Promise<string[]> {
  const result = await db.execute<{ id: string }>(sql`select id from active_agency_ids()`);
  return result.rows.map((row) => row.id);
}

/** The present name of the active agency that used to be called this, if there is one. */
export async function agencyMovedTo(db: Db, subdomain: string): Promise<string | null> {
  const result = await db.execute<{ moved_to: string | null }>(
    sql`select agency_moved_to(${subdomain}) as moved_to`,
  );
  return result.rows[0]?.moved_to ?? null;
}

/** Host-to-agency lookup. Runs before an agency is known. */
export async function agencyBySubdomain(db: Db, subdomain: string): Promise<AgencyRow | null> {
  const result = await db.execute<{
    id: string;
    subdomain: string;
    name: string;
    name_ar: string | null;
    default_locale: DbLocale;
    time_zone: string;
    brand_color: string | null;
  }>(sql`select * from agency_by_subdomain(${subdomain})`);
  const row = result.rows[0];
  if (!row) return null;
  return {
    id: row.id,
    subdomain: row.subdomain,
    name: row.name,
    nameAr: row.name_ar,
    defaultLocale: row.default_locale,
    timeZone: row.time_zone,
    brandColor: row.brand_color,
  };
}

/** Applies the migrations in packages/db/drizzle. Run as cps_owner. */
export async function runMigrations(connectionString: string, migrationsFolder: string) {
  const { db, pool } = createDb(connectionString, 1);
  try {
    await migrate(db, { migrationsFolder });
  } finally {
    await pool.end();
  }
}

/**
 * Runs the repositories run calls in one transaction, joining the enclosing one
 * if there is one. Emails and alerts wait until it commits.
 */
export async function withTenantUnit<T>(db: Db, agencyId: string, run: () => Promise<T>) {
  if (changeTransaction(db, agencyId)) return run();
  const effects: (() => Promise<void>)[] = [];
  const result = await withTenant(db, agencyId, (tx) => inChange(db, agencyId, tx, effects, run));
  for (const effect of effects) await effect();
  return result;
}

/** Keep portal service writes, Tracking, call history and the receipt atomic. */
export async function withTenantChange<T>(
  db: Db,
  agencyId: string,
  run: (tx: TenantTx) => Promise<T>,
) {
  if (changeTransaction(db, agencyId)) throw new Error("Nested change");
  const effects: (() => Promise<void>)[] = [];
  const result = await withTenant(
    db,
    agencyId,
    (tx) => inChange(db, agencyId, tx, effects, () => run(tx)),
    { statementMs: 1500, lockMs: 500 },
    "serializable",
  );
  for (const effect of effects) await effect();
  return result;
}
