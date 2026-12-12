import { Injectable } from "@nestjs/common";
import type { ActivityReport, ActivityWork, EndOfDay, PlannedActivity } from "@cpsdesk/contracts";
import type { Actor, TenantTx } from "@cpsdesk/db";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { isUuid, notFound } from "../../../core/http/not-found";
import { canAddActivity, canFillIn, canSend } from "../access/report-rules";
import { ReportViewerService, type ReportViewer } from "../access/report-viewer";
import { ReportWritesRepository, type LockedReport } from "../access/report-writes.repository";
import { ReportNotifier } from "../notify/report-notifier";
import { ReportReader } from "../open/report-reader";
import {
  addOwnActivity,
  removeActivity,
  saveEndOfDay,
  saveWork,
  sendReport,
} from "./work-changes.repository";

type Rule = typeof canFillIn;
type Write = (tx: TenantTx, report: LockedReport, viewer: ReportViewer) => Promise<void>;

/** The author filling in a report, fixing one sent back, and sending it. */
@Injectable()
export class WorkService {
  constructor(
    private readonly viewers: ReportViewerService,
    private readonly writes: ReportWritesRepository,
    private readonly reader: ReportReader,
    private readonly notifier: ReportNotifier,
  ) {}

  saveWork(
    agencyId: string,
    user: UserRow,
    reportId: string,
    activityId: string,
    work: ActivityWork,
  ): Promise<ActivityReport> {
    if (!isUuid(activityId)) throw notFound();
    // Whoever can still send the report can still work on it; saveWork checks the activity itself.
    return this.change(agencyId, user, reportId, canSend, (tx, report, viewer) =>
      saveWork(tx, viewer, report, activityId, work),
    );
  }

  addActivity(
    agencyId: string,
    user: UserRow,
    reportId: string,
    activity: PlannedActivity,
  ): Promise<ActivityReport> {
    return this.change(agencyId, user, reportId, canAddActivity, (tx, report) =>
      addOwnActivity(tx, report, activity),
    );
  }

  removeActivity(
    agencyId: string,
    user: UserRow,
    reportId: string,
    activityId: string,
  ): Promise<ActivityReport> {
    if (!isUuid(activityId)) throw notFound();
    return this.change(agencyId, user, reportId, canFillIn, (tx, report, viewer) =>
      removeActivity(tx, viewer, report, activityId),
    );
  }

  saveEndOfDay(
    agencyId: string,
    user: UserRow,
    reportId: string,
    endOfDay: EndOfDay,
  ): Promise<ActivityReport> {
    return this.change(agencyId, user, reportId, canFillIn, (tx, report) =>
      saveEndOfDay(tx, report, endOfDay),
    );
  }

  async send(
    agencyId: string,
    user: UserRow,
    reportId: string,
    actor: Actor,
  ): Promise<ActivityReport> {
    const sent = await this.change(agencyId, user, reportId, canSend, (tx, report) =>
      sendReport(tx, report, actor),
    );
    await this.notifier.sent(agencyId, sent, user);
    return sent;
  }

  private async change(
    agencyId: string,
    user: UserRow,
    reportId: string,
    allowed: Rule,
    write: Write,
  ): Promise<ActivityReport> {
    const viewer = await this.viewers.of(agencyId, user);
    await this.writes.change(agencyId, viewer, reportId, { allowed }, (tx, report) =>
      write(tx, report, viewer),
    );
    return this.reader.open(agencyId, viewer, reportId);
  }
}
