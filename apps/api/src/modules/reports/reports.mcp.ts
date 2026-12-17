import { Injectable } from "@nestjs/common";
import {
  reportsOutput,
  reportOutput,
  reportTeamInput,
  reviewersOutput,
  pageInput,
  teamInput,
} from "@cpsdesk/contracts";
import type { Permission } from "@cpsdesk/permissions";
import { pageFrom, pageOfItems } from "../../core/http/paging";
import { readTool } from "../mcp/registry/read-tool";
import type { StaffPrincipal } from "../mcp/access/principal";
import { ReportListsService } from "./lists/report-lists.service";
import { ReportReader } from "./open/report-reader";
import { ReportStaffService } from "./people/report-staff.service";
import { canSeeTeam, canPlanReports } from "./access/report-rules";

const viewer = (p: StaffPrincipal, holds: ReadonlySet<Permission>) => ({
  id: p.userId,
  name: p.displayName,
  isDirector: p.directorFor?.("reports:read") ?? false,
  holds,
});
@Injectable()
export class ReportReads {
  constructor(
    private readonly lists: ReportListsService,
    private readonly reports: ReportReader,
    private readonly staff: ReportStaffService,
  ) {}
  tools() {
    return [
      readTool(
        "list_my_activity_reports",
        "List your own activity reports.",
        pageInput,
        reportsOutput,
        async (p, q, h) => {
          const { items, total } = await this.lists.mineFor(p.agencyId, viewer(p, h), q.page);
          return pageFrom(items, total, q.page);
        },
      ),
      readTool(
        "get_activity_report",
        "Read a visible report and a page of activities by report ID.",
        teamInput,
        reportOutput,
        async (p, q, h) => {
          const report = await this.reports.open(p.agencyId, viewer(p, h), q.id);
          return { ...report, activities: pageOfItems(report.activities, q.page) };
        },
      ),
      readTool(
        "list_team_activity_reports",
        "List team reports you can see by stage or date.",
        reportTeamInput,
        reportsOutput,
        async (p, q, h) => {
          const { items, total } = await this.lists.teamFor(p.agencyId, viewer(p, h), q);
          return pageFrom(items, total, q.page);
        },
        (h, p) => canSeeTeam(viewer(p, h)),
      ),
      readTool(
        "list_activity_report_reviewers",
        "List eligible reviewers other than yourself.",
        pageInput,
        reviewersOutput,
        async (p, q) => pageOfItems(await this.staff.reviewersFor(p.agencyId, p.userId), q.page),
        (h, p) => canPlanReports(viewer(p, h)),
      ),
    ];
  }
}
