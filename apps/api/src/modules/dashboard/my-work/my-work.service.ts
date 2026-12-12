import { Injectable } from "@nestjs/common";
import type { MyWork } from "@cpsdesk/contracts";
import type { AgencyRow } from "@cpsdesk/db";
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
