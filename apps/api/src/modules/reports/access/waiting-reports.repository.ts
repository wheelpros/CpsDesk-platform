import { Inject, Injectable } from "@nestjs/common";
import { activityReports, and, sql, withTenant, type Db } from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";
import { awaitsReviewBy, mineScope, needsAuthor } from "./report-scope";
import type { ReportViewer } from "./report-viewer";

export interface WaitingReports {
  /** Their own reports to fill in, finish or fix. */
  mine: number;
  toReview: number;
}

/** What waits for one person, for the menu badge and the Team tab. */
@Injectable()
export class WaitingReportsRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  async countFor(agencyId: string, viewer: ReportViewer): Promise<WaitingReports> {
    const [row] = await withTenant(this.db, agencyId, (tx) =>
      tx
        .select({
          mine: sql<number>`(count(*) filter (where ${and(mineScope(viewer.id), needsAuthor)}))::int`,
          toReview: sql<number>`(count(*) filter (where ${awaitsReviewBy(viewer)}))::int`,
        })
        .from(activityReports),
    );
    return row!;
  }
}
