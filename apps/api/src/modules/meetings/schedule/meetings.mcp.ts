import { Injectable } from "@nestjs/common";
import { meetingSchedule, scheduleInput } from "@cpsdesk/contracts";
import { readTool } from "../../mcp/registry/read-tool";
import {
  StaffAccessService,
  type ReadContext,
} from "../../connected-apps/access/staff-access.service";
import { staffMeetingViewer } from "../view/meeting-viewer";
import { ScheduleService } from "./schedule.service";

@Injectable()
export class MeetingReads {
  constructor(
    private readonly access: StaffAccessService,
    private readonly schedule: ScheduleService,
  ) {}

  tools() {
    return [
      readTool(
        "list_meetings",
        "List upcoming pending and confirmed meetings visible to you, with topic and attendee name. startsAt is null for a client request that still needs a time.",
        scheduleInput,
        meetingSchedule,
        (p, q) => this.list(p, q),
      ),
      readTool(
        "list_pending_approvals",
        "List client requests waiting for your answer, with topic and client name. startsAt is null when you still have to set the time.",
        scheduleInput,
        meetingSchedule,
        (p, q) => this.list(p, q, true),
      ),
    ];
  }

  async list(connection: ReadContext, input: unknown, pendingOnly = false) {
    const { id, holds } = await this.access.viewer(connection, "meetings:read");
    const { page } = scheduleInput.parse(input);
    return meetingSchedule.parse(
      await this.schedule.upcoming(
        connection.agencyId,
        staffMeetingViewer(id, holds),
        page,
        pendingOnly,
      ),
    );
  }
}
