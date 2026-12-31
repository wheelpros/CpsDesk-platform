import { Inject, Injectable } from "@nestjs/common";
import {
  activeAgencyIds,
  agencyMoment,
  agencyToday,
  and,
  contracts,
  eq,
  isNotNull,
  isNull,
  sql,
  withTenant,
  type Db,
} from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";
import type { Waiting } from "../../../core/jobs/going-live-schedule";

/**
 * Nine in the morning where the agency is: that many days before the end, or
 * the day after it was signed when that is already past.
 */
const remindsAt = agencyMoment(
  sql`greatest("contracts"."ends_on" - "contracts"."reminder_days", "contracts"."updated_at"::date + 1)`,
  sql`time '09:00'`,
);

const stillWanted = and(
  eq(contracts.status, "signed"),
  isNotNull(contracts.reminderDays),
  isNull(contracts.remindedAt),
  sql`"contracts"."ends_on" >= ${agencyToday}`,
);

@Injectable()
export class ContractEndingRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  agencyIds(): Promise<string[]> {
    return activeAgencyIds(this.db);
  }

  /** Contracts to remind the team of by then, whatever an outage missed included. */
  async waiting(agencyId: string, until: Date): Promise<Waiting[]> {
    const rows = await withTenant(this.db, agencyId, (tx) =>
      tx
        .select({ id: contracts.id, at: sql<string>`${remindsAt}` })
        .from(contracts)
        .where(and(stillWanted, sql`${remindsAt} <= ${until.toISOString()}::timestamptz`)),
    );
    return rows.map(({ id, at }) => ({ id, goesLiveAt: new Date(at) }));
  }

  /** Marks the reminder as given. False when it was given already, or isn't due or wanted now. */
  async claim(agencyId: string, id: string): Promise<boolean> {
    const claimed = await withTenant(this.db, agencyId, (tx) =>
      tx
        .update(contracts)
        .set({ remindedAt: new Date() })
        .where(and(eq(contracts.id, id), stillWanted, sql`${remindsAt} <= now()`))
        .returning({ id: contracts.id }),
    );
    return claimed.length > 0;
  }
}
