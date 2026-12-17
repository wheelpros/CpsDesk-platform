import { Injectable } from "@nestjs/common";
import { REPORT_ACTIVITY_LIMIT } from "@cpsdesk/contracts";
import { change, requireChange, type ChangeContext } from "../mcp/changes/change";
import { reportViewerOf } from "./access/report-viewer";
import { ReportReader } from "./open/report-reader";
import { PeopleChecks } from "./people/people-checks";
import { OwnReportsService } from "./plan/own/own-reports.service";
import { WorkService } from "./work/work.service";
import { reportNames } from "./report-names";

@Injectable()
export class ReportChanges {
  constructor(
    private readonly own: OwnReportsService,
    private readonly work: WorkService,
    private readonly reader: ReportReader,
    private readonly checks: PeopleChecks,
  ) {}
  tools() {
    return [
      change(
        "plan_my_activity_report",
        "Create your own activity report draft without sending it.",
        async ({ agency, user, key }, input) => {
          await this.checks.reviewers(agency.id, user.id, input.reviewerIds);
          return {
            state: input.reviewerIds,
            apply: async () =>
              (await this.own.create(agency.id, user, { ...input, idempotencyKey: key })).id,
          };
        },
        (holds) => holds.has("reports.self"),
      ),
      change(
        "add_report_activity",
        "Add an activity to your report.",
        async (ctx, { reportId, ...input }) => {
          const report = await this.current(ctx, reportId);
          requireChange(report.can.addActivity && report.activities.length < REPORT_ACTIVITY_LIMIT);
          return {
            state: report,
            names: reportNames(report),
            apply: async () =>
              (await this.work.addActivity(ctx.agency.id, ctx.user, reportId, input)).id,
          };
        },
        (holds) => holds.has("reports.self"),
      ),
      change(
        "update_report_activity",
        "Update the status and outcome of your report activity.",
        async (ctx, { reportId, activityId, ...input }) => {
          const report = await this.current(ctx, reportId);
          requireChange(report.activities.find((a) => a.id === activityId)?.canWork);
          return {
            state: report,
            names: reportNames(report),
            apply: async () =>
              (await this.work.saveWork(ctx.agency.id, ctx.user, reportId, activityId, input)).id,
          };
        },
      ),
      change(
        "remove_report_activity",
        "Remove an activity from your report.",
        async (ctx, { reportId, activityId }) => {
          const report = await this.current(ctx, reportId);
          requireChange(report.activities.find((a) => a.id === activityId)?.canRemove);
          return {
            state: report,
            names: reportNames(report),
            apply: async () =>
              (await this.work.removeActivity(ctx.agency.id, ctx.user, reportId, activityId)).id,
          };
        },
      ),
      change(
        "save_end_of_day",
        "Replace your end-of-day answers without sending the report.",
        async (ctx, { reportId, endOfDay }) => {
          const report = await this.current(ctx, reportId);
          requireChange(report.can.writeEndOfDay);
          return {
            state: report,
            names: reportNames(report),
            apply: async () =>
              (await this.work.saveEndOfDay(ctx.agency.id, ctx.user, reportId, endOfDay)).id,
          };
        },
      ),
    ];
  }
  private async current({ agency, user, holds }: ChangeContext, id: string) {
    const report = await this.reader.open(agency.id, reportViewerOf(user, holds), id);
    requireChange(report.author.id === user.id);
    return report;
  }
}
