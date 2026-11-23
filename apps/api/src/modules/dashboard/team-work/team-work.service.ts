import { Injectable } from "@nestjs/common";
import type { TeamWork, TeamWorkQuery } from "@cpsdesk/contracts";
import type { UserRow } from "../../../core/auth/sessions.repository";
import { notFound } from "../../../core/http/not-found";
import { DashboardViewerService } from "../dashboard-viewer";
import { serverToday } from "../work-order";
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

  async team(agencyId: string, user: UserRow, query: TeamWorkQuery): Promise<TeamWork> {
    if (user.kind !== "staff") throw notFound();
    const viewer = await this.viewers.staff(agencyId, user);
    if (!viewer.holds.has("pages.dashboard") || !viewer.holds.has("team.overview")) {
      throw notFound();
    }
    const snapshot = await this.work.snapshot(agencyId, viewer);
    return presentTeamWork(snapshot, query.person, serverToday());
  }
}
