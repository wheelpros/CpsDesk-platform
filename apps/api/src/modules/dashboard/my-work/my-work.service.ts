import { Injectable } from "@nestjs/common";
import type { MyWork } from "@cpsdesk/contracts";
import type { AgencyRow } from "@cpsdesk/db";
import type { StaffViewer } from "../../projects/project-viewer";
import { pageFrom } from "../../../core/http/paging";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { todayIn } from "../../../core/time/today-in";
import { reportViewerOf } from "../../reports/access/report-viewer";
import { DashboardViewerService } from "../dashboard-viewer";
import { presentMyWork } from "./my-work-view";
import { MyWorkRepository } from "./my-work.repository";

/** The staff dashboard's My tasks: the person's phases, posts, new leads and reports. */
@Injectable()
export class MyWorkService {
  constructor(
    private readonly viewers: DashboardViewerService,
    private readonly work: MyWorkRepository,
  ) {}

  async phases(agencyId: string, viewer: StaffViewer, page: number) {
    const { rows, total } = await this.work.phases(agencyId, viewer, page);
    return pageFrom(rows, total, page);
  }

  phaseCount(agencyId: string, viewer: StaffViewer) {
    return this.work.phaseCount(agencyId, viewer);
  }

  async mine(agency: AgencyRow, user: UserRow): Promise<MyWork> {
    const viewer = await this.viewers.staff(agency.id, user);
    const rows = await this.work.mine(agency.id, viewer, {
      content: viewer.holds.has("pages.content"),
      inquiries: viewer.holds.has("inquiries.read"),
      reportsAs: reportViewerOf(user, viewer.holds),
    });
    const now = new Date();
    return presentMyWork(rows, now, todayIn(agency.timeZone, now));
  }
}
