import { Injectable } from "@nestjs/common";
import type { StaffMeetingViewer } from "../view/meeting-viewer";
import { pageFrom } from "../../../core/http/paging";
import { ScheduleRepository } from "./schedule.repository";

@Injectable()
export class ScheduleService {
  constructor(private readonly repo: ScheduleRepository) {}

  async upcoming(agencyId: string, viewer: StaffMeetingViewer, page: number, pendingOnly = false) {
    const { items, total } = await this.repo.page(agencyId, viewer, page, pendingOnly);
    return pageFrom(
      items.map((row) => ({ ...row, startsAt: row.startsAt?.toISOString() ?? null })),
      total,
      page,
    );
  }

  today(agencyId: string, viewer: StaffMeetingViewer, day: string, zone: string) {
    return this.repo.today(agencyId, viewer, day, zone);
  }
}
