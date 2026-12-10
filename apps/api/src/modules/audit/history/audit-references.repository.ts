import { Inject, Injectable } from "@nestjs/common";
import { inArray, isNamedTarget, targetFacts, users, withTenant, type Db } from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";
import type { AuditRow } from "./audit.repository";

/** What a page of history points at: people named in its changes, and records that still exist. */
@Injectable()
export class AuditReferencesRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** The names of people a page mentions; anyone since removed is left out. */
  names(agencyId: string, ids: string[]): Promise<Map<string, string>> {
    if (!ids.length) return Promise.resolve(new Map());
    return withTenant(this.db, agencyId, async (tx) => {
      const rows = await tx
        .select({ id: users.id, name: users.name })
        .from(users)
        .where(inArray(users.id, ids));
      return new Map(rows.map((row) => [row.id, row.name]));
    });
  }

  /**
   * Which of the page's targets still exist, keyed "type:id". A session or the
   * agency itself isn't a record that can be deleted, so it always counts.
   * One lookup per distinct target: a page holds at most ten.
   */
  existingTargets(agencyId: string, rows: AuditRow[]): Promise<Set<string>> {
    const keys = new Set(
      rows
        .filter((row) => row.targetType && row.targetId)
        .map((row) => `${row.targetType}:${row.targetId}`),
    );
    return withTenant(this.db, agencyId, async (tx) => {
      const found = new Set<string>();
      for (const key of keys) {
        const [type, id] = key.split(/:(.*)/) as [string, string];
        if (!isNamedTarget(type) || (await targetFacts(tx, type, id))) found.add(key);
      }
      return found;
    });
  }
}
