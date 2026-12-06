import { Injectable } from "@nestjs/common";
import type {
  AnswerMeeting,
  CancelMeeting,
  CreatedMeeting,
  EditMeetingRequest,
  Meeting,
  MeetingList,
  MeetingsQuery,
  OpenTimes,
  OpenTimesQuery,
  RequestMeeting,
} from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import type { UserRow } from "../../../core/auth/sessions.repository";
import { OpenTimesService } from "../availability/open-times.service";
import { ClientHostsService } from "./client-hosts.service";
import { futureInstant } from "../rules/future-instant";
import { applyChange } from "../rules/meeting-changes";
import { cantDoThat, notAnOpenTime } from "../rules/meeting-errors";
import { listOf, upcomingOf, visibleMeeting } from "../view/meeting-queries";
import { canAnswer, canCancel, canEdit, canWithdraw } from "../rules/meeting-rules";
import { toMeeting } from "../view/meeting-view";
import { MeetingViewerService, type ClientMeetingViewer } from "../view/meeting-viewer";
import { MeetingsRepository } from "../meetings.repository";
import { MeetingNotifier } from "../notify/meeting-notifier";
import { MeetingRecipientsRepository } from "../notify/meeting-recipients.repository";

/**
 * The client side, on their Dashboard: their account's meetings, requests
 * from the team's open times, and answers to what the team sends, which only
 * the account's owner gives.
 */
@Injectable()
export class ClientMeetingsService {
  constructor(
    private readonly viewers: MeetingViewerService,
    private readonly meetings: MeetingsRepository,
    private readonly people: MeetingRecipientsRepository,
    private readonly hosts: ClientHostsService,
    private readonly openTimes: OpenTimesService,
    private readonly notifier: MeetingNotifier,
  ) {}

  async between(agencyId: string, user: UserRow, query: MeetingsQuery): Promise<MeetingList> {
    return listOf(this.meetings, agencyId, await this.viewer(agencyId, user), query);
  }

  async upcoming(agencyId: string, user: UserRow): Promise<MeetingList> {
    return upcomingOf(this.meetings, agencyId, await this.viewer(agencyId, user));
  }

  async read(agencyId: string, user: UserRow, id: string): Promise<Meeting> {
    const viewer = await this.viewer(agencyId, user);
    return toMeeting(await visibleMeeting(this.meetings, agencyId, viewer, id), viewer, new Date());
  }

  /** The team's open times, shown in the zone the client's browser is in. */
  async openTimesOf(agency: AgencyRow, user: UserRow, query: OpenTimesQuery): Promise<OpenTimes> {
    const agencyId = agency.id;
    const zone = query.zone ?? agency.timeZone;
    const viewer = await this.viewer(agencyId, user);
    const hosts = await this.hosts.of(agencyId, viewer.clientAccountId);
    return this.openTimes.of(
      agencyId,
      hosts.map((h) => h.id),
      query,
      zone,
    );
  }

  async request(
    agency: AgencyRow,
    user: UserRow,
    input: RequestMeeting,
    actor: Actor,
  ): Promise<CreatedMeeting> {
    const viewer = await this.viewer(agency.id, user);
    const startsAt = await this.openTime(agency.id, viewer, input.startsAt, input.durationMinutes);
    const outcome = await this.meetings.insert(
      agency.id,
      {
        agencyId: agency.id,
        clientAccountId: viewer.clientAccountId,
        requestedBy: "client",
        source: "request",
        requestedByUserId: viewer.id,
        topic: input.topic,
        notes: input.notes,
        startsAt,
        durationMinutes: input.durationMinutes,
        timeZone: input.timeZone,
      },
      actor,
    );
    if (outcome.kind === "clash") throw notAnOpenTime();
    const { id } = outcome;
    await this.notifier.toTeam(agency, id, "requested", viewer.id);
    return { id };
  }

  async edit(
    agency: AgencyRow,
    user: UserRow,
    id: string,
    input: EditMeetingRequest,
    actor: Actor,
  ) {
    const viewer = await this.viewer(agency.id, user);
    const meeting = await visibleMeeting(this.meetings, agency.id, viewer, id);
    if (!canEdit(viewer, meeting, new Date())) throw cantDoThat();
    const unchanged =
      new Date(input.startsAt).getTime() === meeting.startsAt.getTime() &&
      input.durationMinutes === meeting.durationMinutes;
    const startsAt = unchanged
      ? futureInstant(input.startsAt)
      : await this.openTime(agency.id, viewer, input.startsAt, input.durationMinutes);
    const { topic, notes, durationMinutes, timeZone } = input;
    await applyChange(this.meetings, agency.id, id, input.version, {
      change: { topic, notes, startsAt, durationMinutes, timeZone },
      action: "meeting.edit",
      actor,
    });
    await this.notifier.toTeam(agency, id, "request_changed", viewer.id);
    return this.read(agency.id, user, id);
  }

  async answer(agency: AgencyRow, user: UserRow, id: string, input: AnswerMeeting, actor: Actor) {
    const viewer = await this.viewer(agency.id, user);
    const meeting = await visibleMeeting(this.meetings, agency.id, viewer, id);
    if (!canAnswer(viewer, meeting, new Date())) throw cantDoThat();
    const confirmed = input.answer === "confirm";
    await applyChange(this.meetings, agency.id, id, input.version, {
      change: {
        status: confirmed ? "confirmed" : "declined",
        answeredByUserId: viewer.id,
        answeredAt: new Date(),
        attendeeMessage: input.message,
      },
      action: `meeting.${input.answer}`,
      actor,
    });
    await this.notifier.toTeam(
      agency,
      id,
      confirmed ? "confirmed" : "declined",
      viewer.id,
      input.message,
    );
    return this.read(agency.id, user, id);
  }

  async withdraw(agency: AgencyRow, user: UserRow, id: string, input: CancelMeeting, actor: Actor) {
    return this.callOff(agency, user, id, input, actor, "withdraw");
  }

  async cancel(agency: AgencyRow, user: UserRow, id: string, input: CancelMeeting, actor: Actor) {
    return this.callOff(agency, user, id, input, actor, "cancel");
  }

  private async callOff(
    agency: AgencyRow,
    user: UserRow,
    id: string,
    input: CancelMeeting,
    actor: Actor,
    how: "withdraw" | "cancel",
  ) {
    const viewer = await this.viewer(agency.id, user);
    const meeting = await visibleMeeting(this.meetings, agency.id, viewer, id);
    const allowed = how === "withdraw" ? canWithdraw : canCancel;
    if (!allowed(viewer, meeting, new Date())) throw cantDoThat();
    await applyChange(this.meetings, agency.id, id, input.version, {
      change: { status: "cancelled", cancelReason: input.reason },
      action: `meeting.${how}`,
      actor,
    });
    await this.notifier.toTeam(
      agency,
      id,
      how === "withdraw" ? "withdrawn" : "cancelled",
      viewer.id,
      input.reason,
    );
    return this.read(agency.id, user, id);
  }

  /** The time asked for, if it is still one of the team's open times. */
  private async openTime(
    agencyId: string,
    viewer: ClientMeetingViewer,
    value: string,
    durationMinutes: number,
  ) {
    const startsAt = futureInstant(value);
    const hosts = await this.hosts.of(agencyId, viewer.clientAccountId);
    const free = await this.openTimes.hostsFreeAt(
      agencyId,
      hosts.map((h) => h.id),
      startsAt,
      durationMinutes,
    );
    if (free.length === 0) throw notAnOpenTime();
    return startsAt;
  }

  private async viewer(agencyId: string, user: UserRow): Promise<ClientMeetingViewer> {
    const owner = user.clientAccountId
      ? await this.people.ownerOf(agencyId, user.clientAccountId)
      : null;
    return this.viewers.client(user, owner);
  }
}
