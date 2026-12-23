import { Inject, Injectable } from "@nestjs/common";
import {
  and,
  eq,
  asc,
  clientAccounts,
  count,
  inArray,
  meetings as m,
  sql,
  withTenant,
  type Db,
} from "@cpsdesk/db";
import { PAGE_SIZE } from "@cpsdesk/contracts";
import { DB } from "../../../core/database/database.module";
import { offsetOf } from "../../../core/http/paging";
import { stillToCome } from "../meetings.repository";
import { meetingScope } from "../rules/meeting-scope";
import type { StaffMeetingViewer } from "../view/meeting-viewer";

function active(viewer: StaffMeetingViewer) {
  return and(meetingScope(viewer), inArray(m.status, ["pending", "confirmed"]));
}
@Injectable()
export class ScheduleRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  page(agencyId: string, viewer: StaffMeetingViewer, page: number, pendingOnly: boolean) {
    const where = and(
      active(viewer),
      stillToCome(new Date()),
      pendingOnly ? and(eq(m.requestedBy, "client"), eq(m.status, "pending")) : undefined,
    );
    return withTenant(this.db, agencyId, async (tx) => {
      const items = await tx
        .select({
          id: m.id,
          topic: m.topic,
          attendeeName: sql<string>`coalesce(${clientAccounts.name}, ${m.guestName}, '')`,
          startsAt: m.startsAt,
          durationMinutes: m.durationMinutes,
          status: m.status,
        })
        .from(m)
        .leftJoin(clientAccounts, eq(clientAccounts.id, m.clientAccountId))
        .where(where)
        .orderBy(asc(m.startsAt), asc(m.id))
        .limit(PAGE_SIZE)
        .offset(offsetOf(page));
      const [row] = await tx.select({ total: count() }).from(m).where(where);
      return { items, total: row!.total };
    });
  }

  today(agencyId: string, viewer: StaffMeetingViewer, day: string, zone: string) {
    return withTenant(this.db, agencyId, async (tx) => {
      const [row] = await tx
        .select({ total: count() })
        .from(m)
        .where(and(active(viewer), sql`(${m.startsAt} at time zone ${zone})::date = ${day}::date`));
      return row!.total;
    });
  }
}
