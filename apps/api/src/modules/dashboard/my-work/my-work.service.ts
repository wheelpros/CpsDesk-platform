import { Injectable } from "@nestjs/common";
import type { MyWork } from "@cpsdesk/contracts";
import type { UserRow } from "../../../core/auth/sessions.repository";
import { DashboardViewerService } from "../dashboard-viewer";
import { serverToday } from "../work-order";
import { presentMyWork } from "./my-work-view";
import { MyWorkRepository } from "./my-work.repository";

/** The staff dashboard's My tasks: every phase the person is assigned to. */
@Injectable()
export class MyWorkService {
  constructor(
    private readonly viewers: DashboardViewerService,
    private readonly work: MyWorkRepository,
  ) {}

  async mine(agencyId: string, user: UserRow): Promise<MyWork> {
    const viewer = await this.viewers.staff(agencyId, user);
    return presentMyWork(await this.work.mine(agencyId, viewer), serverToday());
  }
}
