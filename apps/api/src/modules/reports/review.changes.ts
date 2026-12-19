import { Injectable } from "@nestjs/common";
import type { ActivityVerdict } from "@cpsdesk/contracts";
import { change, requireChange, type ChangeContext } from "../mcp/changes/change";
import { reportViewerOf } from "./access/report-viewer";
import { ReportReader } from "./open/report-reader";
import { reportNames } from "./report-names";
import { WorkService } from "./work/work.service";
import { ReviewService } from "./review/review.service";

@Injectable()
export class ReviewChanges {
  constructor(
    private readonly work: WorkService,
    private readonly reviews: ReviewService,
    private readonly reader: ReportReader,
  ) {}
  tools() {
    return [
      change(
        "close_activity_report",
        "Send your report to its reviewers.",
        async ({ agency, user, holds, actor }, { reportId }) => {
          const report = await this.reader.open(agency.id, reportViewerOf(user, holds), reportId);
          requireChange(
            report.author.id === user.id &&
              report.can.send &&
              report.activities.length &&
              (report.requestedBy || report.reviewers.length) &&
              (!report.endOfDay.challenges || report.endOfDay.challengePriority),
          );
          return {
            state: report,
            names: reportNames(report),
            // With no reviewer left it goes to the Director, as ReportNotifier does.
            about: {
              reviewers: report.reviewers.length
                ? report.reviewers.map((person) => person.name ?? person.id)
                : "Director",
            },
            apply: async () => (await this.work.send(agency.id, user, reportId, actor)).id,
          };
        },
      ),
      change(
        "review_report_activity",
        "Submit the verdict on a single-activity report. For multiple activities use review_activity_report.",
        (ctx, { reportId, verdict, note }) => this.review(ctx, reportId, [verdict], note),
      ),
      change(
        "review_activity_report",
        "Submit one verdict per activity. Any request for changes returns the report to its author.",
        (ctx, { reportId, verdicts, note }) => this.review(ctx, reportId, verdicts, note),
      ),
    ];
  }
  private async review(
    { agency, user, principal, holds, actor }: ChangeContext,
    id: string,
    verdicts: ActivityVerdict[],
    note: string | null,
  ) {
    const viewer = reportViewerOf(user, holds);
    viewer.isDirector = viewer.isDirector && !!principal.directorFor?.("report_reviews:write");
    const report = await this.reader.open(agency.id, viewer, id);
    const ids = new Set(verdicts.map((v) => v.activityId));
    requireChange(
      report.can.review &&
        report.activities.length === verdicts.length &&
        ids.size === verdicts.length &&
        report.activities.every((a) => ids.has(a.id)),
    );
    return {
      state: report,
      names: reportNames(report),
      about: { author: report.author.name },
      apply: async () =>
        (
          await this.reviews.review(
            agency.id,
            user,
            id,
            { verdicts, note, version: report.version },
            actor,
          )
        ).id,
    };
  }
}
