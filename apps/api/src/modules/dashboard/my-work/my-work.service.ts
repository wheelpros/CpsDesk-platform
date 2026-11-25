import { Injectable } from "@nestjs/common";
import type { MyWork } from "@cpsdesk/contracts";
import type { AgencyRow } from "@cpsdesk/db";
import type { UserRow } from "../../../core/auth/sessions.repository";
import { todayIn } from "../../../core/time/today-in";
import { DashboardViewerService } from "../dashboard-viewer";
import { presentMyWork } from "./my-work-view";
import { MyWorkRepository } from "./my-work.repository";

/** The staff dashboard's My tasks: every phase the person is assigned to. */
@Injectable()
export class MyWorkService {
  constructor(
    private readonly viewers: DashboardViewerService,
    private readonly work: MyWorkRepository,
  ) {}

  async mine(agency: AgencyRow, user: UserRow): Promise<MyWork> {
    const viewer = await this.viewers.staff(agency.id, user);
    const { rows, history } = await this.work.mine(agency.id, viewer);
    const now = new Date();
    return presentMyWork(rows, history, now, todayIn(agency.timeZone, now));
  }
}
