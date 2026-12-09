import type { AuditAction } from "@cpsdesk/contracts";
import { Inject, Injectable } from "@nestjs/common";
import {
  agencies,
  eq,
  recordAudit,
  sql,
  withTenant,
  type Actor,
  type Db,
  type TenantTx,
} from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";

export type TimeZoneRow = Pick<typeof agencies.$inferSelect, "timeZone" | "timeZoneSetAt">;

/** The agency's own row; the database lets the API change nothing on it but the zone. */
@Injectable()
export class TimeZoneRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  async read(agencyId: string): Promise<TimeZoneRow> {
    return withTenant(this.db, agencyId, async (tx) => {
      const [row] = await tx.select(zone).from(agencies).where(eq(agencies.id, agencyId));
      return row!;
    });
  }

  async isKnown(agencyId: string, timeZone: string): Promise<boolean> {
    return withTenant(this.db, agencyId, async (tx) => {
      const { rows } = await tx.execute(
        sql`select 1 from pg_timezone_names where name = ${timeZone}`,
      );
      return rows.length > 0;
    });
  }

  async choose(agencyId: string, timeZone: string, actor: Actor): Promise<TimeZoneRow> {
    return withTenant(this.db, agencyId, async (tx) =>
      save(tx, agencyId, await lock(tx, agencyId), timeZone, actor, "agency.time_zone_changed"),
    );
  }

  /** Saves a detected zone, unless one is already settled. */
  async settle(agencyId: string, timeZone: string, actor: Actor): Promise<TimeZoneRow> {
    return withTenant(this.db, agencyId, async (tx) => {
      const before = await lock(tx, agencyId);
      if (before.timeZoneSetAt) return before;
      return save(tx, agencyId, before, timeZone, actor, "agency.time_zone_detected");
    });
  }
}

const zone = { timeZone: agencies.timeZone, timeZoneSetAt: agencies.timeZoneSetAt };

async function lock(tx: TenantTx, agencyId: string): Promise<TimeZoneRow> {
  const [row] = await tx.select(zone).from(agencies).where(eq(agencies.id, agencyId)).for("update");
  return row!;
}

async function save(
  tx: TenantTx,
  agencyId: string,
  before: TimeZoneRow,
  timeZone: string,
  actor: Actor,
  action: AuditAction,
): Promise<TimeZoneRow> {
  const [row] = await tx
    .update(agencies)
    .set({ timeZone, timeZoneSetAt: new Date() })
    .where(eq(agencies.id, agencyId))
    .returning(zone);
  await recordAudit(tx, agencyId, actor, {
    action,
    targetType: "agency",
    targetId: agencyId,
    before: { timeZone: before.timeZone },
    after: { timeZone },
  });
  return row!;
}
