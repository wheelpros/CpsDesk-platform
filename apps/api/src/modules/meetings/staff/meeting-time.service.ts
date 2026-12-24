import { Injectable } from "@nestjs/common";
import type { Meeting, SetMeetingTime } from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { applyChange } from "../meeting-changes";
import { MeetingWritesRepository } from "../meeting-writes.repository";
import { MeetingsRepository } from "../meetings.repository";
import { MeetingNotifier } from "../notify/meeting-notifier";
import { futureInstant } from "../rules/future-instant";
import { cantDoThat } from "../rules/meeting-errors";
import { canSetTime } from "../rules/meeting-rules";
import { planTiming } from "../rules/meeting-timing";
import { visibleMeeting } from "../view/meeting-queries";
import { MeetingViewerService } from "../view/meeting-viewer";
import { MeetingAttendeesService } from "./meeting-attendees.service";
import { MeetingsService } from "./meetings.service";

/** Staff answer a client's request that came without a time by giving it one. */
@Injectable()
export class MeetingTimeService {
  constructor(
    private readonly viewers: MeetingViewerService,
    private readonly meetings: MeetingsRepository,
    private readonly writes: MeetingWritesRepository,
    private readonly attendees: MeetingAttendeesService,
    private readonly notifier: MeetingNotifier,
    private readonly staffMeetings: MeetingsService,
  ) {}

  async set(
    agency: AgencyRow,
    user: UserRow,
    id: string,
    input: SetMeetingTime,
    actor: Actor,
  ): Promise<Meeting> {
    const viewer = await this.viewers.booker(agency.id, user);
    const meeting = await visibleMeeting(this.meetings, agency.id, viewer, id);
    if (!canSetTime(viewer, meeting)) throw cantDoThat();
    const { memberId, version, ...details } = input;
    const startsAt = futureInstant(input.startsAt);
    const member = await this.attendees.forRequest(agency.id, user, meeting, memberId);
    const timing = { ...details, startsAt, attendeeUserId: member?.id ?? null };
    const plan = planTiming(viewer, meeting, timing, new Date());
    if (!plan) throw cantDoThat();
    await applyChange(this.writes, agency.id, id, version, { ...plan.write, actor });
    await this.notifier.toClient(agency, id, plan.event, viewer.id);
    return this.staffMeetings.read(agency.id, user, id);
  }
}
