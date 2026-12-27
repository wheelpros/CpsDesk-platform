import { Injectable } from "@nestjs/common";
import type { Permission } from "@cpsdesk/permissions";
import { change, requireChange } from "../../../mcp/changes/change";
import { reportViewerOf } from "../../access/report-viewer";
import { ReportReader } from "../../open/report-reader";
import { reportNames } from "../../report-names";
import { WithdrawService } from "../withdraw/withdraw.service";
import { checkDueDate } from "./check-due-date";
import { RequestsService } from "./requests.service";

const mayRequest = (holds: ReadonlySet<Permission>) => holds.has("reports.create");

@Injectable()
export class ReportRequestChanges {
  constructor(
    private readonly requests: RequestsService,
    private readonly withdrawals: WithdrawService,
    private readonly reader: ReportReader,
  ) {}

  tools() {
    return [this.request(), this.changePlan(), this.withdraw()];
  }

  private request() {
    return change(
      "request_activity_report",
      "Ask people for a report due on a day. Each gets their own copy of the plan, and you review it.",
      async ({ agency, user, actor, key }, input) => {
        const { people } = await this.requests.prepareRequest(agency, user, input);
        return {
          state: people,
          names: Object.fromEntries(people.map(({ id, name }) => [id, name])),
          apply: async () => {
            const request = { ...input, idempotencyKey: key };
            return (await this.requests.create(agency, user, request, actor)).ids[0];
          },
        };
      },
      mayRequest,
    );
  }

  private changePlan() {
    return change(
      "update_requested_report",
      "Change the title, due day or plan of a report you asked for, until it is sent. activities replaces the whole plan.",
      async ({ agency, user, holds, actor }, { id, ...input }) => {
        requireChange(Object.keys(input).length);
        const report = await this.reader.open(agency.id, reportViewerOf(user, holds), id);
        const { requestedBy, can, title, dueDate, activities, version } = report;
        requireChange(requestedBy && dueDate && can.edit);
        if (input.dueDate && input.dueDate !== dueDate) checkDueDate(agency, input.dueDate);
        const planned = new Set(activities.map((activity) => activity.id));
        requireChange((input.activities ?? []).every((a) => !a.id || planned.has(a.id)));
        const plan = {
          title,
          dueDate,
          activities: activities.map((a) => ({ id: a.id, title: a.title, details: a.details })),
          ...input,
          version,
        };
        return {
          state: report,
          names: reportNames(report),
          about: { author: report.author.name, title, dueDate },
          apply: async () => (await this.requests.updatePlan(agency, user, id, plan, actor)).id,
        };
      },
      mayRequest,
    );
  }

  private withdraw() {
    return change(
      "withdraw_requested_report",
      "Take back a report you asked for before any work on it. The request is removed.",
      async ({ agency, user, holds, actor }, { id }) => {
        const report = await this.reader.open(agency.id, reportViewerOf(user, holds), id);
        // An own draft would be deleted for good, which stays in the portal.
        requireChange(report.requestedBy && report.can.withdraw);
        return {
          state: report,
          names: reportNames(report),
          about: { author: report.author.name, dueDate: report.dueDate },
          apply: async () => {
            await this.withdrawals.withdraw(agency.id, user, id, actor);
            return id;
          },
        };
      },
      mayRequest,
    );
  }
}
