import type { StaffMeetingViewer } from "../view/meeting-viewer";
import { pageFrom } from "../../../core/http/paging";
import type { ScheduleRepository } from "./schedule.repository";

export class ScheduleService {
  constructor(private readonly repo: ScheduleRepository) {}
  async upcoming(agencyId: string, viewer: StaffMeetingViewer, page: number) {
    const { items, total } = await this.repo.page(agencyId, viewer, page);
    return pageFrom(
      items.map((row) => ({ ...row, startsAt: row.startsAt.toISOString() })),
      total,
      page,
    );
  }
  today(agencyId: string, viewer: StaffMeetingViewer, day: string, zone: string) {
    return this.repo.today(agencyId, viewer, day, zone);
  }
}
