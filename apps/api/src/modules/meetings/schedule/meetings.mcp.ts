import { meetingSchedule, scheduleInput } from "@cpsdesk/contracts";
import type {
  StaffAccessService,
  StaffConnection,
} from "../../connected-apps/access/staff-access.service";
import { staffMeetingViewer } from "../view/meeting-viewer";
import type { ScheduleService } from "./schedule.service";
export class MeetingReads {
  constructor(
    private readonly access: StaffAccessService,
    private readonly schedule: ScheduleService,
  ) {}
  async list(connection: StaffConnection, input: unknown) {
    const { id, holds } = await this.access.viewer(connection, "list_meetings");
    const { page } = scheduleInput.parse(input);
    return meetingSchedule.parse(
      await this.schedule.upcoming(connection.agencyId, staffMeetingViewer(id, holds), page),
    );
  }
}
