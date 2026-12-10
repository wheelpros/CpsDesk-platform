import { Inject, Injectable } from "@nestjs/common";
import type { PlannedActivity } from "@cpsdesk/contracts";
import {
  activityReports,
  and,
  asc,
  desc,
  eq,
  isNotNull,
  ne,
  reportActivities,
  withTenant,
  type Db,
} from "@cpsdesk/db";
import { DB } from "../../../../core/database/database.module";

/** What someone left undone on the last report they sent. */
@Injectable()
export class UnfinishedRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  async of(agencyId: string, authorId: string): Promise<PlannedActivity[]> {
    return withTenant(this.db, agencyId, async (tx) => {
      const [last] = await tx
        .select({ id: activityReports.id })
        .from(activityReports)
        .where(and(eq(activityReports.authorUserId, authorId), isNotNull(activityReports.sentAt)))
        .orderBy(desc(activityReports.sentAt))
        .limit(1);
      if (!last) return [];
      return tx
        .select({ title: reportActivities.title, details: reportActivities.details })
        .from(reportActivities)
        .where(and(eq(reportActivities.reportId, last.id), ne(reportActivities.status, "done")))
        .orderBy(asc(reportActivities.position));
    });
  }
}
