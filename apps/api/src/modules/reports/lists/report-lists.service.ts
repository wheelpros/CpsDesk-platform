import { Injectable } from "@nestjs/common";
import type { MyReportsPage, TeamReportsPage, TeamReportsQuery } from "@cpsdesk/contracts";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { pageFrom } from "../../../core/http/paging";
import { canSeeTeam } from "../access/report-rules";
import { ReportViewerService, type ReportViewer } from "../access/report-viewer";
import { requireRight } from "../access/require-right";
import { ReportListsRepository } from "./report-lists.repository";
import { presentRow } from "./report-rows";

/** My reports and the Team list. */
@Injectable()
export class ReportListsService {
  constructor(
    private readonly viewers: ReportViewerService,
    private readonly lists: ReportListsRepository,
  ) {}

  async mine(agencyId: string, user: UserRow, page: number): Promise<MyReportsPage> {
    const viewer = await this.viewers.of(agencyId, user);
    return this.mineFor(agencyId, viewer, page);
  }
  async mineFor(agencyId: string, viewer: ReportViewer, page: number) {
    const { rows, person, total, needsYou } = await this.lists.mine(agencyId, viewer, page);
    const items = rows.map((row) => presentRow(viewer, row, person));
    return { ...pageFrom(items, total, page), needsYou };
  }

  async team(agencyId: string, user: UserRow, query: TeamReportsQuery): Promise<TeamReportsPage> {
    const viewer = await this.viewers.of(agencyId, user);
    return this.teamFor(agencyId, viewer, query);
  }
  async teamFor(agencyId: string, viewer: ReportViewer, query: TeamReportsQuery) {
    requireRight(canSeeTeam(viewer));
    const { rows, person, total, counts } = await this.lists.team(agencyId, viewer, query);
    const items = rows.map((row) => presentRow(viewer, row, person));
    return { ...pageFrom(items, total, query.page), counts };
  }
}
