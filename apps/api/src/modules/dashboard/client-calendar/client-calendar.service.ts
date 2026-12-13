import { Injectable } from "@nestjs/common";
import type { CalendarQuery, ClientCalendar } from "@cpsdesk/contracts";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { shortTime } from "../../projects/phases/phase-view";
import { DashboardViewerService } from "../dashboard-viewer";
import { ClientCalendarRepository } from "./client-calendar.repository";

/** The client dashboard's calendar: their project updates, day by day. */
@Injectable()
export class ClientCalendarService {
  constructor(
    private readonly viewers: DashboardViewerService,
    private readonly calendar: ClientCalendarRepository,
  ) {}

  async between(agencyId: string, user: UserRow, query: CalendarQuery): Promise<ClientCalendar> {
    const viewer = this.viewers.client(user);
    const rows = await this.calendar.between(agencyId, viewer, query.from, query.to);
    return { items: rows.map((row) => ({ ...row, time: shortTime(row.time) })) };
  }
}
