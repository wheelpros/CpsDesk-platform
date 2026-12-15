import { Inject, Injectable } from "@nestjs/common";
import { activityReports, agencies, and, eq, withTenant, type Db } from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";

@Injectable()
export class DueReminderRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** The report, if it is still unsent, still due that day and its agency is active. */
  async stillDue(agencyId: string, reportId: string, dueDate: string) {
    const [report] = await withTenant(this.db, agencyId, (tx) =>
      tx
        .select({
          id: activityReports.id,
          title: activityReports.title,
          authorId: activityReports.authorUserId,
        })
        .from(activityReports)
        .innerJoin(agencies, eq(agencies.id, activityReports.agencyId))
        .where(
          and(
            eq(activityReports.id, reportId),
            eq(activityReports.dueDate, dueDate),
            eq(activityReports.status, "open"),
            eq(agencies.status, "active"),
          ),
        ),
    );
    return report ?? null;
  }
}
