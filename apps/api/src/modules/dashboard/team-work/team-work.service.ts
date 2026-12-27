import { Injectable } from "@nestjs/common";
import type { TeamWork, TeamWorkQuery } from "@cpsdesk/contracts";
import type { AgencyRow } from "@cpsdesk/db";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { notFound } from "../../../core/http/not-found";
import { todayIn } from "../../../core/time/today-in";
import { canSeeTeam } from "../../reports/access/report-rules";
import { reportViewerOf } from "../../reports/access/report-viewer";
import { DashboardViewerService } from "../dashboard-viewer";
import { presentTeamWork } from "./team-work-view";
import { TeamWorkRepository } from "./team-work.repository";

/**
 * The Team tasks tab, for those with team.overview (the Director by default).
 * Anyone else gets the same 404 as a record that isn't there, so the tab
 * can't be found by asking.
 */
@Injectable()
export class TeamWorkService {
  constructor(
    private readonly viewers: DashboardViewerService,
    private readonly work: TeamWorkRepository,
  ) {}

  async team(
    agency: Pick<AgencyRow, "id" | "timeZone">,
    user: UserRow,
    query: TeamWorkQuery,
  ): Promise<TeamWork> {
    if (user.kind !== "staff") throw notFound();
    const viewer = await this.viewers.staff(agency.id, user);
    if (!viewer.holds.has("pages.dashboard") || !viewer.holds.has("team.overview")) {
      throw notFound();
    }
    const reportViewer = reportViewerOf(user, viewer.holds);
    const seesReports = viewer.holds.has("pages.daily_reports") && canSeeTeam(reportViewer);
    const snapshot = await this.work.snapshot(agency.id, viewer, {
      content: viewer.holds.has("pages.content"),
      leads: viewer.holds.has("inquiries.write")
        ? "all"
        : viewer.holds.has("inquiries.read")
          ? "own"
          : "none",
      reportsAs: seesReports ? reportViewer : null,
    });
    const now = new Date();
    return presentTeamWork(snapshot, query.person, now, todayIn(agency.timeZone, now));
  }
}
