import { ForbiddenException, Injectable } from "@nestjs/common";
import type {
  MyReportsPage,
  ReportOptions,
  TeamReportsPage,
  TeamReportsQuery,
} from "@cpsdesk/contracts";
import type { AgencyRow } from "@cpsdesk/db";
import type { UserRow } from "../../../core/auth/sessions.repository";
import { pageFrom } from "../../../core/http/paging";
import { todayIn } from "../../../core/time/today-in";
import { canCreateOwn, canRequest, canSeeTeam } from "../access/report-rules";
import { ReportStaffService } from "../people/report-staff.service";
import { ReportViewerService } from "../access/report-viewer";
import { WaitingReportsRepository } from "../access/waiting-reports.repository";
import { ReportListsRepository } from "./report-lists.repository";
import { presentRow } from "./report-rows";

/** My reports, the Team list, and what the pages around them need. */
@Injectable()
export class ReportListsService {
  constructor(
    private readonly viewers: ReportViewerService,
    private readonly lists: ReportListsRepository,
    private readonly staff: ReportStaffService,
    private readonly waiting: WaitingReportsRepository,
  ) {}

  async mine(agencyId: string, user: UserRow, page: number): Promise<MyReportsPage> {
    const viewer = await this.viewers.of(agencyId, user);
    const { rows, person, total, needsYou } = await this.lists.mine(agencyId, viewer, page);
    const items = rows.map((row) => presentRow(viewer, row, person));
    return { ...pageFrom(items, total, page), needsYou };
  }

  async team(agencyId: string, user: UserRow, query: TeamReportsQuery): Promise<TeamReportsPage> {
    const viewer = await this.viewers.of(agencyId, user);
    if (!canSeeTeam(viewer)) throw new ForbiddenException("You don't have permission to do that");
    const { rows, person, total, counts } = await this.lists.team(agencyId, viewer, query);
    const items = rows.map((row) => presentRow(viewer, row, person));
    return { ...pageFrom(items, total, query.page), counts };
  }

  async options(agency: AgencyRow, user: UserRow): Promise<ReportOptions> {
    const viewer = await this.viewers.of(agency.id, user);
    const can = {
      createOwn: canCreateOwn(viewer),
      request: canRequest(viewer),
      seeTeam: canSeeTeam(viewer),
      manageTemplates: canRequest(viewer),
    };
    const [people, reviewers, waiting] = await Promise.all([
      can.seeTeam ? this.staff.peopleFor(agency.id, viewer.id) : [],
      can.createOwn || can.request ? this.staff.reviewersFor(agency.id, viewer.id) : [],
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
