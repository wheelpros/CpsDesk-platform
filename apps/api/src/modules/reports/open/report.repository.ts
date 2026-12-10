import { Inject, Injectable } from "@nestjs/common";
import {
  activityReports,
  and,
  asc,
  eq,
  reportActivities,
  reportFiles,
  reportReviewers,
  withTenant,
  type Db,
} from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";
import { peopleOf, type PersonLookup } from "../access/report-people";
import { reportScope } from "../access/report-scope";
import type { ReportViewer } from "../access/report-viewer";
import { reportsWhere, type ListedReport } from "../lists/report-rows";
import { reviewsOf, standingVerdicts, type ReviewRow, type Verdict } from "./report-reviews";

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
      const activities = await tx
        .select()
        .from(reportActivities)
        .where(eq(reportActivities.reportId, id))
        .orderBy(asc(reportActivities.position), asc(reportActivities.id));
      const files = await tx
        .select()
        .from(reportFiles)
        .where(eq(reportFiles.reportId, id))
        .orderBy(asc(reportFiles.createdAt), asc(reportFiles.id));
      const reviewers = await tx
        .select({ id: reportReviewers.userId })
        .from(reportReviewers)
        .where(eq(reportReviewers.reportId, id));
      const reviews = await reviewsOf(tx, id);
      const verdicts = await standingVerdicts(tx, id);
      const reviewerIds = reviewers.map((reviewer) => reviewer.id);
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
