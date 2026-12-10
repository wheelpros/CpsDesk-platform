import { Injectable } from "@nestjs/common";
import type { ActivityReport, ChangeReviewers, ReviewReport } from "@cpsdesk/contracts";
import type { Actor } from "@cpsdesk/db";
import type { UserRow } from "../../../core/auth/sessions.repository";
import { canChangeReviewers, canReopen, canReview } from "../access/report-rules";
import { ReportViewerService } from "../access/report-viewer";
import { ReportWritesRepository } from "../access/report-writes.repository";
import { ReportNotifier } from "../notify/report-notifier";
import { ReportReader } from "../open/report-reader";
import { PlanChecks } from "../plan/plan-checks";
import { changeReviewers, reopenReport, saveReview } from "./review-changes";

/** Reviewing a sent report, choosing who reviews it, and reopening a finished one. */
@Injectable()
export class ReviewService {
  constructor(
    private readonly viewers: ReportViewerService,
    private readonly writes: ReportWritesRepository,
    private readonly checks: PlanChecks,
    private readonly reader: ReportReader,
    private readonly notifier: ReportNotifier,
  ) {}

  async review(
    agencyId: string,
    user: UserRow,
    reportId: string,
    input: ReviewReport,
    actor: Actor,
  ): Promise<ActivityReport> {
    const viewer = await this.viewers.of(agencyId, user);
    const check = { allowed: canReview, version: input.version };
    await this.writes.change(agencyId, viewer, reportId, check, (tx, report) =>
      saveReview(tx, report, viewer.id, input, actor),
    );
    const reviewed = await this.reader.open(agencyId, viewer, reportId);
    await this.notifier.reviewed(agencyId, reviewed, viewer);
    return reviewed;
  }

  async changeReviewers(
    agencyId: string,
    user: UserRow,
    reportId: string,
    input: ChangeReviewers,
    actor: Actor,
  ): Promise<ActivityReport> {
    const viewer = await this.viewers.of(agencyId, user);
    const current = await this.reader.open(agencyId, viewer, reportId);
    const already = current.reviewers.map((reviewer) => reviewer.id);
    await this.checks.reviewers(agencyId, current.author.id, input.reviewerIds, already);
    const check = { allowed: canChangeReviewers, version: input.version };
    const joined = await this.writes.change(agencyId, viewer, reportId, check, (tx, report) =>
      changeReviewers(tx, report, input.reviewerIds, actor),
    );
    const changed = await this.reader.open(agencyId, viewer, reportId);
    await this.notifier.reviewersJoined(agencyId, changed, joined);
    return changed;
  }

  async reopen(
    agencyId: string,
    user: UserRow,
    reportId: string,
    actor: Actor,
  ): Promise<ActivityReport> {
    const viewer = await this.viewers.of(agencyId, user);
    await this.writes.change(agencyId, viewer, reportId, { allowed: canReopen }, (tx, report) =>
      reopenReport(tx, report, viewer.id, actor),
    );
    return this.reader.open(agencyId, viewer, reportId);
  }
}
