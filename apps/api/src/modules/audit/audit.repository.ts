import { Inject, Injectable } from "@nestjs/common";
import {
  and,
  auditEvents,
  clientAccounts,
  count,
  desc,
  eq,
  ilike,
  inArray,
  isNamedTarget,
  or,
  sql,
  targetFacts,
  users,
  withTenant,
  type Db,
  type SQL,
} from "@cpsdesk/db";
import { PAGE_SIZE, auditActionsIn, type AuditQuery } from "@cpsdesk/contracts";
import { DB } from "../../core/database/database.module";
import { containsPattern, offsetOf } from "../../core/http/paging";

export type AuditRow = typeof auditEvents.$inferSelect & {
  /** False when the actor has since been removed. */
  actorExists: boolean;
  clientName: string | null;
};

export interface AuditFilter extends Omit<AuditQuery, "tz" | "page"> {
  timeZone: string;
}

/** The first instant of a calendar day in a zone. */
const startOf = (day: string, timeZone: string) =>
  sql`((${day}::date)::timestamp at time zone ${timeZone})`;

function conditions(filter: AuditFilter): SQL | undefined {
  const search = filter.q ? containsPattern(filter.q) : null;
  return and(
    filter.person ? eq(auditEvents.actorUserId, filter.person) : undefined,
    filter.area ? inArray(auditEvents.action, auditActionsIn(filter.area)) : undefined,
    filter.client ? eq(auditEvents.clientAccountId, filter.client) : undefined,
    filter.via ? eq(auditEvents.via, filter.via) : undefined,
    filter.from
      ? sql`${auditEvents.createdAt} >= ${startOf(filter.from, filter.timeZone)}`
      : undefined,
    filter.to
      ? sql`${auditEvents.createdAt} < ${startOf(filter.to, filter.timeZone)} + interval '1 day'`
      : undefined,
    search
      ? or(
          ilike(auditEvents.actorName, search),
          ilike(auditEvents.actorCompany, search),
          ilike(auditEvents.targetLabel, search),
        )
      : undefined,
  );
}

@Injectable()
export class AuditRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** One page, newest first, and how many match in all. */
  page(agencyId: string, filter: AuditFilter, page: number) {
    const where = conditions(filter);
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
   */
  existingTargets(agencyId: string, rows: AuditRow[]): Promise<Set<string>> {
    const keys = [
      ...new Set(
        rows
          .filter((row) => row.targetType && row.targetId)
          .map((row) => `${row.targetType}:${row.targetId}`),
      ),
    ];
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
