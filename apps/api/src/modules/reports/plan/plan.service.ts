import { Injectable } from "@nestjs/common";
import type {
  ActivityReport,
  CreatedReport,
  CreateOwnReport,
  RequestedReports,
  RequestReports,
  UnfinishedActivities,
  UpdateOwnReport,
  UpdatePlan,
} from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import type { UserRow } from "../../../core/auth/sessions.repository";
import { StorageService } from "../../../core/storage/storage.service";
import {
  canCreateOwn,
  canEdit,
  canRequest,
  canWithdraw,
  isOwnReport,
  type ReportFacts,
} from "../access/report-rules";
import { ReportViewerService, type ReportViewer } from "../access/report-viewer";
import { ReportWritesRepository } from "../access/report-writes.repository";
import { DueReminderService } from "../notify/due-reminder.service";
import { ReportNotifier } from "../notify/report-notifier";
import { ReportReader } from "../open/report-reader";
import { NewReportsRepository } from "./new-reports.repository";
import { PlanChecks, requireRight } from "./plan-checks";
import { saveOwnDraft, savePlan, withdrawReport } from "./plan-changes";
import { UnfinishedRepository } from "./unfinished.repository";

const canEditOwn = (viewer: ReportViewer, report: ReportFacts) =>
  isOwnReport(report) && canEdit(viewer, report);
const canEditPlan = (viewer: ReportViewer, report: ReportFacts) =>
  !isOwnReport(report) && canEdit(viewer, report);

/** Creating, requesting, changing and withdrawing reports, up to the moment they are sent. */
@Injectable()
export class PlanService {
  constructor(
    private readonly viewers: ReportViewerService,
    private readonly checks: PlanChecks,
    private readonly newReports: NewReportsRepository,
    private readonly unfinishedWork: UnfinishedRepository,
    private readonly writes: ReportWritesRepository,
    private readonly reader: ReportReader,
    private readonly storage: StorageService,
    private readonly notifier: ReportNotifier,
    private readonly reminders: DueReminderService,
  ) {}

  async createOwn(agencyId: string, user: UserRow, input: CreateOwnReport): Promise<CreatedReport> {
    const viewer = await this.viewers.of(agencyId, user);
    requireRight(canCreateOwn(viewer));
    await this.checks.reviewers(agencyId, viewer.id, input.reviewerIds);
    return { id: await this.newReports.createOwn(agencyId, viewer.id, input) };
  }

  async unfinished(agencyId: string, user: UserRow): Promise<UnfinishedActivities> {
    const viewer = await this.viewers.of(agencyId, user);
    return { items: await this.unfinishedWork.of(agencyId, viewer.id) };
  }

  async request(
    agency: AgencyRow,
    user: UserRow,
    input: RequestReports,
    actor: Actor,
  ): Promise<RequestedReports> {
    const viewer = await this.viewers.of(agency.id, user);
    requireRight(canRequest(viewer));
    this.checks.dueDate(agency, input.dueDate);
    await this.checks.people(agency.id, viewer.id, input.personIds);
    const { ids, made } = await this.newReports.request(agency.id, viewer.id, input, actor);
    for (const { id, authorId } of made) {
      await this.notifier.requested(agency.id, { id, title: input.title }, authorId, viewer);
      await this.reminders.schedule(agency, id, input.dueDate);
    }
    return { ids };
  }

  async updateOwn(
    agencyId: string,
    user: UserRow,
    reportId: string,
    input: UpdateOwnReport,
  ): Promise<ActivityReport> {
    const viewer = await this.viewers.of(agencyId, user);
    const current = await this.reader.open(agencyId, viewer, reportId);
    const already = current.reviewers.map((reviewer) => reviewer.id);
    await this.checks.reviewers(agencyId, current.author.id, input.reviewerIds, already);
    const check = { allowed: canEditOwn, version: input.version };
    await this.writes.change(agencyId, viewer, reportId, check, (tx, report) =>
      saveOwnDraft(tx, report, input),
    );
    return this.reader.open(agencyId, viewer, reportId);
  }

  async updatePlan(
    agency: AgencyRow,
    user: UserRow,
    reportId: string,
    input: UpdatePlan,
    actor: Actor,
  ): Promise<ActivityReport> {
    const viewer = await this.viewers.of(agency.id, user);
    const check = { allowed: canEditPlan, version: input.version };
    await this.writes.change(agency.id, viewer, reportId, check, async (tx, report) => {
      if (input.dueDate !== report.dueDate) this.checks.dueDate(agency, input.dueDate);
      await savePlan(tx, report, input, actor);
    });
    const changed = await this.reader.open(agency.id, viewer, reportId);
    await this.notifier.planChanged(agency.id, changed, viewer);
    await this.reminders.schedule(agency, reportId, input.dueDate);
    return changed;
  }

  async withdraw(agencyId: string, user: UserRow, reportId: string, actor: Actor): Promise<void> {
    const viewer = await this.viewers.of(agencyId, user);
    const check = { allowed: canWithdraw };
    const { report, keys } = await this.writes.change(
      agencyId,
      viewer,
      reportId,
      check,
      async (tx, report) => ({ report, keys: await withdrawReport(tx, report, actor) }),
    );
    await this.storage.removeQuietly(keys);
    if (!isOwnReport(report)) {
      await this.notifier.withdrawn(agencyId, report, report.authorUserId, viewer);
    }
  }
}
