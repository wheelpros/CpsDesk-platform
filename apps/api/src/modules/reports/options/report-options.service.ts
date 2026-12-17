import { Injectable } from "@nestjs/common";
import type { ReportOptions } from "@cpsdesk/contracts";
import type { AgencyRow } from "@cpsdesk/db";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { todayIn } from "../../../core/time/today-in";
import { canPlanReports, canCreateOwn, canRequest, canSeeTeam } from "../access/report-rules";
import { ReportViewerService } from "../access/report-viewer";
import { WaitingReportsRepository } from "../access/waiting-reports.repository";
import { ReportStaffService } from "../people/report-staff.service";

/** What the report pages offer the viewer: their rights, and the people to choose from. */
@Injectable()
export class ReportOptionsService {
  constructor(
    private readonly viewers: ReportViewerService,
    private readonly staff: ReportStaffService,
    private readonly waiting: WaitingReportsRepository,
  ) {}

  async of(agency: AgencyRow, user: UserRow): Promise<ReportOptions> {
    const viewer = await this.viewers.of(agency.id, user);
    const can = {
      createOwn: canCreateOwn(viewer),
      request: canRequest(viewer),
      seeTeam: canSeeTeam(viewer),
      manageTemplates: canRequest(viewer),
    };
    const [people, reviewers, waiting] = await Promise.all([
      can.seeTeam ? this.staff.peopleFor(agency.id, viewer.id) : [],
      canPlanReports(viewer) ? this.staff.reviewersFor(agency.id, viewer.id) : [],
      this.waiting.countFor(agency.id, viewer),
    ]);
    return {
      today: todayIn(agency.timeZone, new Date()),
      can,
      toReview: waiting.toReview,
      people: people.map(toChoice),
      reviewers: reviewers.map(toChoice),
    };
  }
}

const toChoice = ({ id, name, role }: UserRow) => ({
  id,
  name,
  role: role as ReportOptions["people"][number]["role"],
});
