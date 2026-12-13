import { Injectable } from "@nestjs/common";
import type { ClientSchedule, ScheduleQuery } from "@cpsdesk/contracts";
import type { AgencyRow } from "@cpsdesk/db";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { isUuid, notFound } from "../../../core/http/not-found";
import { todayIn } from "../../../core/time/today-in";
import { shortTime } from "../phases/phase-view";
import { ProjectViewerService } from "../project-viewer";
import { ClientScheduleRepository } from "./client-schedule.repository";

/** The month of a client's work, for their profile: Appointments and the Daily Schedule. */
@Injectable()
export class ClientScheduleService {
  constructor(
    private readonly viewers: ProjectViewerService,
    private readonly schedule: ClientScheduleRepository,
  ) {}

  async month(
    agency: AgencyRow,
    user: UserRow,
    clientId: string,
    query: ScheduleQuery,
  ): Promise<ClientSchedule> {
    const viewer = await this.viewers.staff(agency.id, user);
    if (!isUuid(clientId) || !(await this.schedule.clientVisible(agency.id, viewer, clientId))) {
      throw notFound();
    }
    const month = query.month ?? todayIn(agency.timeZone, new Date()).slice(0, 7);
    const rows = await this.schedule.month(agency.id, viewer, clientId, month);
    return { month, items: rows.map((row) => ({ ...row, time: shortTime(row.time) })) };
  }
}
