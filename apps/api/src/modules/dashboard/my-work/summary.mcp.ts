import { ForbiddenException } from "@nestjs/common";
import { workInput, workSummary } from "@cpsdesk/contracts";
import { todayIn } from "../../../core/time/today-in";
import type {
  StaffAccessService,
  StaffConnection,
} from "../../connected-apps/access/staff-access.service";
import { staffMeetingViewer } from "../../meetings/view/meeting-viewer";
import type { ScheduleService } from "../../meetings/schedule/schedule.service";
import type { MetadataService } from "../../notifications/inbox/metadata.service";

export class SummaryRead {
  constructor(
    private readonly access: StaffAccessService,
    private readonly schedule: ScheduleService,
    private readonly notices: MetadataService,
  ) {}
  async get(connection: StaffConnection, input: unknown, agency: { id: string; timeZone: string }) {
    const reads = await this.access.discover(connection);
    if (agency.id !== connection.agencyId || !reads.has("get_my_work_summary"))
      throw new ForbiddenException();
    workInput.parse(input);
    const day = todayIn(agency.timeZone, new Date());
    const holds = reads.get("list_meetings");
    const { userId } = connection;
    return workSummary.parse({
      day,
      ...(holds && {
        meetingsToday: await this.schedule.today(
          agency.id,
          staffMeetingViewer(userId, holds),
          day,
          agency.timeZone,
        ),
      }),
      ...(reads.has("list_my_notifications") && {
        unreadNotifications: await this.notices.unread(agency.id, userId),
      }),
    });
  }
}
