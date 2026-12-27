import { Injectable } from "@nestjs/common";
import { change, requireChange } from "../../mcp/changes/change";
import { reportViewerOf } from "../access/report-viewer";
import { ReportReader } from "../open/report-reader";
import { PeopleChecks } from "../people/people-checks";
import { reportNames } from "../report-names";
import { ReviewService } from "./review.service";

@Injectable()
export class ReviewerChanges {
  constructor(
    private readonly reviews: ReviewService,
    private readonly checks: PeopleChecks,
    private readonly reader: ReportReader,
  ) {}

  tools() {
    return [this.setReviewers(), this.reopen()];
  }

  private setReviewers() {
    return change(
      "set_report_reviewers",
      "Replace the reviewers of a report that isn't reviewed yet.",
      async ({ agency, user, holds, actor }, { id, reviewerIds }) => {
        const report = await this.reader.open(agency.id, reportViewerOf(user, holds), id);
        requireChange(report.can.changeReviewers);
        await this.checks.reviewersOn(agency.id, report, reviewerIds);
        const { version } = report;
        return {
          state: report,
          names: reportNames(report),
          about: {
            author: report.author.name,
            currentReviewers: report.reviewers.map((person) => person.name ?? person.id),
          },
          apply: async () =>
            (
              await this.reviews.changeReviewers(
                agency.id,
                user,
                id,
                { reviewerIds, version },
                actor,
              )
            ).id,
        };
      },
    );
  }

  private reopen() {
    return change(
      "reopen_activity_report",
      "Open a reviewed report again so it can be reviewed once more.",
      async ({ agency, user, holds, actor }, { id }) => {
        const report = await this.reader.open(agency.id, reportViewerOf(user, holds), id);
        requireChange(report.can.reopen);
        return {
          state: report,
          names: reportNames(report),
          about: { author: report.author.name },
          apply: async () => (await this.reviews.reopen(agency.id, user, id, actor)).id,
        };
      },
      (_holds, p) => p.directorFor?.("report_requests:write") ?? false,
    );
  }
}
