import { Injectable, ForbiddenException } from "@nestjs/common";
import { workInput, workSummary, scheduleInput, myPhasesOutput } from "@cpsdesk/contracts";
import { MyWorkService } from "./my-work.service";
import { readTool } from "../../mcp/registry/read-tool";
import { todayIn } from "../../../core/time/today-in";
import {
  StaffAccessService,
  type ReadContext,
} from "../../connected-apps/access/staff-access.service";
import { staffMeetingViewer } from "../../meetings/view/meeting-viewer";
import { ScheduleService } from "../../meetings/schedule/schedule.service";
import { MetadataService } from "../../notifications/inbox/metadata.service";

@Injectable()
export class SummaryRead {
  constructor(
    private readonly access: StaffAccessService,
    private readonly schedule: ScheduleService,
    private readonly notices: MetadataService,
    private readonly work: MyWorkService,
  ) {}

  tools() {
    return [
      readTool(
        "get_dashboard",
        "Get the agency date and assigned phase count, plus today's meetings and unread notices when approved.",
        workInput,
        workSummary,
        (p, q) => this.get(p, q, { id: p.agencyId, timeZone: p.timeZone }),
      ),
      readTool(
        "list_my_phases",
        "List phases assigned to you with due dates, your current status and which of your inputs are still empty.",
        scheduleInput,
        myPhasesOutput,
        async (p, q) =>
          this.work.phases(p.agencyId, await this.access.viewer(p, "work:read"), q.page),
      ),
    ];
  }

  async get(connection: ReadContext, input: unknown, agency: { id: string; timeZone: string }) {
    const reads = await this.access.forRead(connection);
    const work = reads.get("work:read");
    if (agency.id !== connection.agencyId || !work) throw new ForbiddenException();
    workInput.parse(input);
    const day = todayIn(agency.timeZone, new Date());
    const holds = reads.get("meetings:read");
    const { userId } = connection;
    return workSummary.parse({
      day,
      assignedPhases: await this.work.phaseCount(agency.id, {
        kind: "staff",
        id: userId,
        holds: work,
      }),
      ...(holds && {
        meetingsToday: await this.schedule.today(
          agency.id,
          staffMeetingViewer(userId, holds),
          day,
          agency.timeZone,
        ),
      }),
      ...(reads.has("notifications:read") && {
        unreadNotifications: await this.notices.unread(
          agency.id,
          userId,
          reads.has("announcements:read"),
        ),
      }),
    });
  }
}
