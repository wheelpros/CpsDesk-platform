import { Inject, Injectable } from "@nestjs/common";
import { activeAgencyIds, pruneAuditEvents, sql, withTenant, type Db } from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";

/** prune_audit_events() removes at most this many rows a call. */
const BATCH = 5000;

@Injectable()
export class AuditRetentionRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  agencyIds(): Promise<string[]> {
    return activeAgencyIds(this.db);
  }

  /** Removes the agency's events past 12 months, a batch per transaction. */
  async removeOld(agencyId: string): Promise<void> {
    let removed = BATCH;
    while (removed === BATCH) {
      removed = await withTenant(this.db, agencyId, async (tx) => {
        const audit = await pruneAuditEvents(tx);
        const calls = await tx.execute<{ n: number }>(sql`select prune_mcp_calls() as n`);
        return Math.max(audit, calls.rows[0]!.n);
      });
    }
  }
}
