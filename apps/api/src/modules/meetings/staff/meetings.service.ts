import { Injectable } from "@nestjs/common";
import type {
  AnswerMeeting,
  CancelMeeting,
  CreatedMeeting,
  CreateMeeting,
  EditMeeting,
  Meeting,
  MeetingList,
  MeetingsQuery,
} from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { ClientsService } from "../../clients/clients.service";
import { futureInstant } from "../rules/future-instant";
import { applyChange } from "../meeting-changes";
import { cantDoThat, clashError } from "../rules/meeting-errors";
import { calledOffOf, listOf, upcomingOf, visibleMeeting } from "../view/meeting-queries";
import { planAnswer, planCancellation } from "../rules/meeting-responses";
import { canEdit } from "../rules/meeting-rules";
import { countsOf, toMeeting } from "../view/meeting-view";
import { MeetingViewerService, type StaffMeetingViewer } from "../view/meeting-viewer";
import { MeetingsRepository } from "../meetings.repository";
import { MeetingWritesRepository } from "../meeting-writes.repository";
import { MeetingNotifier } from "../notify/meeting-notifier";
import { rangeOf } from "../rules/time";
import { MeetingAttendeesService } from "./meeting-attendees.service";

/** The staff side of meetings: the Appointments page and its dialogs. */
@Injectable()
export class MeetingsService {
  constructor(
    private readonly viewers: MeetingViewerService,
    private readonly meetings: MeetingsRepository,
    private readonly writes: MeetingWritesRepository,
    private readonly clients: ClientsService,
    private readonly attendees: MeetingAttendeesService,
    private readonly notifier: MeetingNotifier,
  ) {}

  async between(agencyId: string, user: UserRow, query: MeetingsQuery): Promise<MeetingList> {
    const viewer = await this.viewers.booker(agencyId, user);
    return listOf(this.meetings, agencyId, viewer, query);
  }

  /** Everything still to come, for the tabs. */
  async upcoming(agencyId: string, user: UserRow): Promise<MeetingList> {
    const viewer = await this.viewers.booker(agencyId, user);
    return upcomingOf(this.meetings, agencyId, viewer);
  }

  async calledOff(agencyId: string, user: UserRow): Promise<Meeting[]> {
    return calledOffOf(this.meetings, agencyId, await this.viewers.booker(agencyId, user));
  }

  /**
   * The Appointments section of a client's profile: every meeting of a client
   * the viewer may open, read-only unless calendar.use lets them act.
   */
  async ofClient(
    agencyId: string,
    user: UserRow,
    clientId: string,
    query: MeetingsQuery,
  ): Promise<MeetingList> {
    const { account } = await this.clients.visible(agencyId, user, clientId);
    const viewer = await this.viewers.staff(agencyId, user);
    const { from, to } = rangeOf(query);
    const now = new Date();
    const items = (await this.meetings.ofClient(agencyId, account.id, from, to)).map((row) =>
      toMeeting(row, viewer, now),
    );
    const ahead = items.filter((m) => m.startsAt && new Date(m.startsAt) > now);
    return { items, counts: countsOf(ahead) };
  }

  async read(agencyId: string, user: UserRow, id: string): Promise<Meeting> {
    const viewer = await this.viewers.booker(agencyId, user);
    return this.readFor(agencyId, viewer, id);
  }

  async readFor(agencyId: string, viewer: StaffMeetingViewer, id: string) {
    return toMeeting(await visibleMeeting(this.meetings, agencyId, viewer, id), viewer, new Date());
  }

  async create(
    agency: AgencyRow,
    user: UserRow,
    input: CreateMeeting,
    actor: Actor,
  ): Promise<CreatedMeeting> {
    const viewer = await this.viewers.booker(agency.id, user);
    const startsAt = futureInstant(input.startsAt);
    const attendee =
      input.attendee.kind === "client"
        ? await this.attendees.clientSide(agency.id, user, input.attendee)
        : { guestName: input.attendee.name, guestEmail: input.attendee.email };
    const direct = input.mode === "direct";
    const { durationMinutes } = input;
    const outcome = await this.writes.insert(
      agency.id,
      {
        agencyId: agency.id,
        ...attendee,
        hostUserId: viewer.id,
        requestedBy: "staff",
        source: input.mode,
        requestedByUserId: viewer.id,
        topic: input.topic,
        notes: input.notes,
        startsAt,
        durationMinutes,
        timeZone: input.timeZone,
        status: direct ? "confirmed" : "pending",
      },
      actor,
      input.force ? null : { hostUserId: viewer.id, startsAt, durationMinutes },
    );
    if (outcome.kind === "clash") throw clashError(outcome.clashes);
    const { id } = outcome;
    await this.notifier.toClient(agency, id, direct ? "booked" : "proposed", viewer.id);
    return { id };
  }

  async edit(agency: AgencyRow, user: UserRow, id: string, input: EditMeeting, actor: Actor) {
    const viewer = await this.viewers.booker(agency.id, user);
    const meeting = await visibleMeeting(this.meetings, agency.id, viewer, id);
    if (!canEdit(viewer, meeting, new Date())) throw cantDoThat();
    const startsAt = futureInstant(input.startsAt);
    const { topic, notes, durationMinutes, timeZone } = input;
    const { hostUserId } = meeting;
    const attendeeUserId = await this.attendees.afterEdit(agency.id, user, meeting, input.memberId);
    const told = await this.notifier.clientSide(agency.id, id, viewer.id);
    await applyChange(this.writes, agency.id, id, input.version, {
      change: { topic, notes, startsAt, durationMinutes, timeZone, attendeeUserId },
      action: "meeting.updated",
      actor,
      needs:
        hostUserId && !input.force ? { hostUserId, startsAt, durationMinutes, exceptId: id } : null,
    });
    await this.notifier.edited(agency, id, viewer.id, told);
    return this.read(agency.id, user, id);
  }

  async answer(agency: AgencyRow, user: UserRow, id: string, input: AnswerMeeting, actor: Actor) {
    await this.respond(agency, user, id, input, actor);
    return this.read(agency.id, user, id);
  }

  /** A declined unassigned request may immediately leave this staff member's scope. */
  async respond(agency: AgencyRow, user: UserRow, id: string, input: AnswerMeeting, actor: Actor) {
    const viewer = await this.viewers.booker(agency.id, user);
    const meeting = await visibleMeeting(this.meetings, agency.id, viewer, id);
    const plan = planAnswer(viewer, meeting, input, new Date());
    if (!plan) throw cantDoThat();
    await applyChange(this.writes, agency.id, id, input.version, { ...plan.write, actor });
    await this.notifier.toClient(agency, id, plan.event, viewer.id, input.message);
  }

  async cancel(agency: AgencyRow, user: UserRow, id: string, input: CancelMeeting, actor: Actor) {
    const viewer = await this.viewers.booker(agency.id, user);
    const meeting = await visibleMeeting(this.meetings, agency.id, viewer, id);
    const plan = planCancellation(viewer, meeting, "cancel", input.reason, new Date());
    if (!plan) throw cantDoThat();
    await applyChange(this.writes, agency.id, id, input.version, { ...plan.write, actor });
    await this.notifier.toClient(agency, id, plan.event, viewer.id, input.reason);
    return this.read(agency.id, user, id);
  }
}
