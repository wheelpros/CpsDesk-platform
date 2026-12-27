import { Injectable } from "@nestjs/common";
import type {
  ActivityReport,
  RequestedReports,
  RequestReports,
  UpdatePlan,
} from "@cpsdesk/contracts";
import { afterCommit, type Actor, type AgencyRow } from "@cpsdesk/db";
import type { UserRow } from "../../../../core/auth/sessions/sessions.repository";
import { canEdit, canRequest, isOwnReport, type ReportFacts } from "../../access/report-rules";
import { ReportViewerService, type ReportViewer } from "../../access/report-viewer";
import { ReportWritesRepository } from "../../access/report-writes.repository";
import { requireRight } from "../../access/require-right";
import { DueReminderService } from "../../notify/due-reminder.service";
import { ReportNotifier } from "../../notify/report-notifier";
import { ReportReader } from "../../open/report-reader";
import { PeopleChecks } from "../../people/people-checks";
import { checkDueDate } from "./check-due-date";
import { RequestsRepository } from "./requests.repository";
import { savePlan } from "./save-plan.repository";

const canEditPlan = (viewer: ReportViewer, report: ReportFacts) =>
  !isOwnReport(report) && canEdit(viewer, report);

/** Reports asked of other people, and the plan of each until it is sent. */
@Injectable()
export class RequestsService {
  constructor(
    private readonly viewers: ReportViewerService,
    private readonly checks: PeopleChecks,
    private readonly requests: RequestsRepository,
    private readonly writes: ReportWritesRepository,
    private readonly reader: ReportReader,
    private readonly notifier: ReportNotifier,
    private readonly reminders: DueReminderService,
  ) {}

  /** Whether this person may ask these people for a report by that day. */
  async prepareRequest(
    agency: AgencyRow,
    user: UserRow,
    input: Pick<RequestReports, "dueDate" | "personIds">,
  ) {
    const viewer = await this.viewers.of(agency.id, user);
    requireRight(canRequest(viewer));
    checkDueDate(agency, input.dueDate);
    const people = await this.checks.people(agency.id, viewer.id, input.personIds);
    return { viewer, people };
  }

  async create(
    agency: AgencyRow,
    user: UserRow,
    input: RequestReports,
    actor: Actor,
  ): Promise<RequestedReports> {
    const { viewer } = await this.prepareRequest(agency, user, input);
    const { ids, made } = await this.requests.create(agency.id, viewer.id, input, actor);
    for (const { id, authorId } of made) {
      await this.notifier.requested(agency.id, { id, title: input.title }, authorId, viewer);
      await afterCommit(() => this.reminders.schedule(agency, id, input.dueDate));
    }
    return { ids };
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
      if (input.dueDate !== report.dueDate) checkDueDate(agency, input.dueDate);
      await savePlan(tx, report, input, actor);
    });
    const changed = await this.reader.open(agency.id, viewer, reportId);
    await this.notifier.planChanged(agency.id, changed, viewer);
    await afterCommit(() => this.reminders.schedule(agency, reportId, input.dueDate));
    return changed;
  }
}
