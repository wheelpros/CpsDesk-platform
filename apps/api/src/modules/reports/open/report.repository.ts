import { Inject, Injectable } from "@nestjs/common";
import {
  activityReports,
  and,
  asc,
  eq,
  reportActivities,
  reportFiles,
  withTenant,
  type Db,
} from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";
import { reportScope } from "../access/report-scope";
import type { ReportViewer } from "../access/report-viewer";
import { reportsWhere, type ListedReport } from "../parts/listed-reports.repository";
import { activitiesOf } from "../parts/report-activities.repository";
import { reviewerIdsOf } from "../parts/report-reviewers.repository";
import {
  reviewsOf,
  standingVerdicts,
  type ReviewRow,
  type Verdict,
} from "../parts/report-reviews.repository";
import { peopleOf, type PersonLookup } from "../people/report-people.repository";

export interface ReportRecord extends ListedReport {
  activities: (typeof reportActivities.$inferSelect)[];
  verdicts: ReadonlyMap<string, Verdict>;
  files: (typeof reportFiles.$inferSelect)[];
  reviewerIds: string[];
  reviews: ReviewRow[];
  person: PersonLookup;
}

/** One report with everything its page shows. */
@Injectable()
export class ReportRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** Null when it isn't there or isn't the viewer's to see. */
  async find(agencyId: string, viewer: ReportViewer, id: string): Promise<ReportRecord | null> {
    return withTenant(this.db, agencyId, async (tx) => {
      const visible = and(eq(activityReports.id, id), reportScope(viewer));
      const [found] = await reportsWhere(tx, viewer.id, visible);
      if (!found) return null;
      const activities = await activitiesOf(tx, id);
      const files = await tx
        .select()
        .from(reportFiles)
        .where(eq(reportFiles.reportId, id))
        .orderBy(asc(reportFiles.createdAt), asc(reportFiles.id));
      const reviewerIds = await reviewerIdsOf(tx, id);
      const reviews = await reviewsOf(tx, id);
      const verdicts = await standingVerdicts(tx, id);
      const person = await peopleOf(tx, [
        found.report.authorUserId,
        found.report.createdBy,
        ...reviewerIds,
        ...reviews.flatMap((review) => [review.reviewerUserId, review.reopenedBy ?? []].flat()),
      ]);
      return { ...found, activities, verdicts, files, reviewerIds, reviews, person };
    });
  }
}
