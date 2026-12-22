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
import { afterCommit, type Actor, type AgencyRow } from "@cpsdesk/db";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { ClientOpenTimesService } from "./client-open-times.service";
import { futureInstant } from "../rules/future-instant";
import { applyChange } from "../meeting-changes";
import { cantDoThat, notAnOpenTime } from "../rules/meeting-errors";
import { calledOffOf, listOf, upcomingOf, visibleMeeting } from "../view/meeting-queries";
import { planAnswer, planCancellation } from "../rules/meeting-responses";
import { canEdit } from "../rules/meeting-rules";
import { toMeeting } from "../view/meeting-view";
import { MeetingViewerService, type ClientMeetingViewer } from "../view/meeting-viewer";
import { MeetingsRepository } from "../meetings.repository";
import { MeetingWritesRepository } from "../meeting-writes.repository";
import { MeetingNotifier } from "../notify/meeting-notifier";
import { MeetingRecipientsRepository } from "../notify/meeting-recipients.repository";

/**
 * The client side, on their Dashboard: their account's meetings, requests
 * from the team's open times, and answers to what the team sends, which only
 * the person it's with gives, or the account's owner when nobody was chosen.
 */
@Injectable()
export class ClientMeetingsService {
  constructor(
    private readonly viewers: MeetingViewerService,
    private readonly meetings: MeetingsRepository,
    private readonly writes: MeetingWritesRepository,
    private readonly people: MeetingRecipientsRepository,
    private readonly openTimes: ClientOpenTimesService,
    private readonly notifier: MeetingNotifier,
  ) {}

  async between(agencyId: string, user: UserRow, query: MeetingsQuery): Promise<MeetingList> {
    return listOf(this.meetings, agencyId, await this.viewer(agencyId, user), query);
  }

  async upcoming(agencyId: string, user: UserRow): Promise<MeetingList> {
    return upcomingOf(this.meetings, agencyId, await this.viewer(agencyId, user));
  }

  async calledOff(agencyId: string, user: UserRow): Promise<Meeting[]> {
    return calledOffOf(this.meetings, agencyId, await this.viewer(agencyId, user));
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
    return this.openTimes.of(agencyId, viewer.clientAccountId, query, zone);
  }

  async request(
    agency: AgencyRow,
    user: UserRow,
    input: RequestMeeting,
    actor: Actor,
  ): Promise<CreatedMeeting> {
    const viewer = await this.viewer(agency.id, user);
    const startsAt = await this.openTimes.check(
      agency.id,
      viewer.clientAccountId,
      input.startsAt,
      input.durationMinutes,
    );
    const outcome = await this.writes.insert(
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
    await afterCommit(() => this.notifier.toTeam(agency, id, "requested", viewer.id));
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
      : await this.openTimes.check(
          agency.id,
          viewer.clientAccountId,
          input.startsAt,
          input.durationMinutes,
        );
    const { topic, notes, durationMinutes, timeZone } = input;
    await applyChange(this.writes, agency.id, id, input.version, {
      change: { topic, notes, startsAt, durationMinutes, timeZone },
      action: "meeting.updated",
      actor,
    });
    await this.notifier.toTeam(agency, id, "request_changed", viewer.id);
    return this.read(agency.id, user, id);
  }

  async answer(agency: AgencyRow, user: UserRow, id: string, input: AnswerMeeting, actor: Actor) {
    const viewer = await this.viewer(agency.id, user);
    const meeting = await visibleMeeting(this.meetings, agency.id, viewer, id);
    const plan = planAnswer(viewer, meeting, input, new Date());
    if (!plan) throw cantDoThat();
    await applyChange(this.writes, agency.id, id, input.version, { ...plan.write, actor });
    await afterCommit(() => this.notifier.toTeam(agency, id, plan.event, viewer.id, input.message));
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
    const plan = planCancellation(viewer, meeting, how, input.reason, new Date());
    if (!plan) throw cantDoThat();
    await applyChange(this.writes, agency.id, id, input.version, { ...plan.write, actor });
    await this.notifier.toTeam(agency, id, plan.event, viewer.id, input.reason);
    return this.read(agency.id, user, id);
  }

  private async viewer(agencyId: string, user: UserRow): Promise<ClientMeetingViewer> {
    const owner = user.clientAccountId
      ? await this.people.ownerOf(agencyId, user.clientAccountId)
      : null;
    return this.viewers.client(user, owner);
  }
}
