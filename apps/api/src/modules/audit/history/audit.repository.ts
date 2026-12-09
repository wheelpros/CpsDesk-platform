import { Inject, Injectable } from "@nestjs/common";
import {
  auditEvents,
  clientAccounts,
  count,
  desc,
  eq,
  sql,
  users,
  withTenant,
  type Db,
} from "@cpsdesk/db";
import { PAGE_SIZE } from "@cpsdesk/contracts";
import { DB } from "../../../core/database/database.module";
import { offsetOf } from "../../../core/http/paging";
import { auditConditions, type AuditFilter } from "./audit-conditions";

export type AuditRow = typeof auditEvents.$inferSelect & {
  /** False when the actor has since been removed. */
  actorExists: boolean;
  clientName: string | null;
};

@Injectable()
export class AuditRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** One page, newest first, and how many match in all. */
  page(agencyId: string, filter: AuditFilter, page: number) {
    const where = auditConditions(filter);
    return withTenant(this.db, agencyId, async (tx) => {
      const rows = await tx
        .select({
          event: auditEvents,
          actorExists: sql<boolean>`${users.id} is not null`,
          clientName: clientAccounts.name,
        })
        .from(auditEvents)
        .leftJoin(users, eq(users.id, auditEvents.actorUserId))
        .leftJoin(clientAccounts, eq(clientAccounts.id, auditEvents.clientAccountId))
        .where(where)
        .orderBy(desc(auditEvents.createdAt), desc(auditEvents.id))
        .limit(PAGE_SIZE)
        .offset(offsetOf(page));
      const [{ total } = { total: 0 }] = await tx
        .select({ total: count() })
        .from(auditEvents)
        .where(where);
      const items: AuditRow[] = rows.map(({ event, actorExists, clientName }) => ({
        ...event,
        actorExists,
        clientName,
      }));
      return { items, total };
    });
  }
}
