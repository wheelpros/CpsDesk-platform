import { eq, sql } from "drizzle-orm";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import pg from "pg";
import * as schema from "./schema";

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
): Promise<T> {
  if (!/^[0-9a-f-]{36}$/i.test(agencyId)) throw new Error("withTenant: invalid agency id");
  return db.transaction(async (tx) => {
    await tx.execute(sql`select set_config('app.agency_id', ${agencyId}, true)`);
    return fn(tx);
  });
}

export interface AgencyRow {
  id: string;
  subdomain: string;
  name: string;
  nameAr: string | null;
  defaultLocale: "ar" | "en";
  timeZone: string;
  brandColor: string | null;
}

/** Host-to-agency lookup. The one read that runs before an agency is known. */
/** One agency by id, as the API works with it, for work that starts without a request. */
export async function agencyById(db: Db, agencyId: string): Promise<AgencyRow | null> {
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
      .where(eq(agencies.id, agencyId)),
  );
  return row ?? null;
}

/** Every active agency, for work that visits each in turn. */
export async function activeAgencyIds(db: Db): Promise<string[]> {
  const result = await db.execute<{ id: string }>(sql`select id from active_agency_ids()`);
  return result.rows.map((row) => row.id);
}

export async function agencyBySubdomain(db: Db, subdomain: string): Promise<AgencyRow | null> {
  const result = await db.execute<{
    id: string;
    subdomain: string;
    name: string;
    name_ar: string | null;
    default_locale: "ar" | "en";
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

export type AuditVia = "browser" | "ai" | "system";

/** Who is acting, carried from the request into every audited write. */
export interface Actor {
  userId: string | null;
  via: AuditVia;
  ipAddress: string | null;
  requestId: string | null;
}

/**
 * Apps narrow the action names by declaring this interface's `action` member
 * (the API points it at the contracts catalogue), so a mistyped action fails
 * to compile without this package depending on the catalogue.
 */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export interface AuditActionRegistry {}
export type AuditActionName = AuditActionRegistry extends { action: infer A extends string }
  ? A
  : string;

export interface AuditEntry {
  action: AuditActionName;
  targetType?: string;
  targetId?: string;
  before?: unknown;
  after?: unknown;
}

/**
 * Records an audit event inside the caller's transaction, so the change and
 * its record commit or roll back together.
 */
export async function recordAudit(tx: TenantTx, agencyId: string, actor: Actor, entry: AuditEntry) {
  await tx.insert(schema.auditEvents).values({
    agencyId,
    actorUserId: actor.userId,
    via: actor.via,
    ipAddress: actor.ipAddress,
    requestId: actor.requestId,
    action: entry.action,
    targetType: entry.targetType ?? null,
    targetId: entry.targetId ?? null,
    before: entry.before ?? null,
    after: entry.after ?? null,
  });
}
