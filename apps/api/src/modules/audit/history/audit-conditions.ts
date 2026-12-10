import { and, auditEvents, eq, ilike, inArray, or, sql, type SQL } from "@cpsdesk/db";
import { auditActionsIn, type AuditQuery } from "@cpsdesk/contracts";
import { containsPattern } from "../../../core/http/paging";

export interface AuditFilter extends Omit<AuditQuery, "tz" | "page"> {
  timeZone: string;
}

/** The first instant of a calendar day in a zone. */
const startOf = (day: string, timeZone: string) =>
  sql`((${day}::date)::timestamp at time zone ${timeZone})`;

const searchOf = (q: string) => {
  const pattern = containsPattern(q);
  return or(
    ilike(auditEvents.actorName, pattern),
    ilike(auditEvents.actorCompany, pattern),
    ilike(auditEvents.targetLabel, pattern),
  );
};

/** The where clause for a filtered history; days are read in the filter's time zone. */
export function auditConditions(filter: AuditFilter): SQL | undefined {
  const { from, to, timeZone } = filter;
  return and(
    filter.person ? eq(auditEvents.actorUserId, filter.person) : undefined,
    filter.area ? inArray(auditEvents.action, auditActionsIn(filter.area)) : undefined,
    filter.client ? eq(auditEvents.clientAccountId, filter.client) : undefined,
    filter.via ? eq(auditEvents.via, filter.via) : undefined,
    from ? sql`${auditEvents.createdAt} >= ${startOf(from, timeZone)}` : undefined,
    to ? sql`${auditEvents.createdAt} < ${startOf(to, timeZone)} + interval '1 day'` : undefined,
    filter.q ? searchOf(filter.q) : undefined,
  );
}
