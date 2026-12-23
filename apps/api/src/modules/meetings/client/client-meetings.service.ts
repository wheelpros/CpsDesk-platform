import { Injectable } from "@nestjs/common";
import type {
  AnswerMeeting,
  CancelMeeting,
  CreatedMeeting,
  EditMeetingRequest,
  Meeting,
  MeetingList,
  MeetingsQuery,
  RequestMeeting,
} from "@cpsdesk/contracts";
import { afterCommit, type Actor, type AgencyRow } from "@cpsdesk/db";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { applyChange } from "../meeting-changes";
import { cantDoThat, clashError } from "../rules/meeting-errors";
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
 * The client side, on their Dashboard: their account's meetings, requests the
 * team sets a time for, and answers to what the team sends, which only the
 * person it's with gives, or the account's owner when nobody was chosen.
 */
@Injectable()
export class ClientMeetingsService {
  constructor(
    private readonly viewers: MeetingViewerService,
    private readonly meetings: MeetingsRepository,
    private readonly writes: MeetingWritesRepository,
    private readonly people: MeetingRecipientsRepository,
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

  async request(
    agency: AgencyRow,
    user: UserRow,
    input: RequestMeeting,
    actor: Actor,
  ): Promise<CreatedMeeting> {
    const viewer = await this.viewer(agency.id, user);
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
      },
      actor,
    );
    if (outcome.kind === "clash") throw clashError(outcome.clashes);
    const { id } = outcome;
    await afterCommit(() => this.notifier.toTeam(agency, id, "requested", viewer.id));
    return { id };
  }

  /** Rewording a request; one asked for with a time, as they once were, keeps it. */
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
    const { topic, notes, version } = input;
    await applyChange(this.writes, agency.id, id, version, {
      change: { topic, notes },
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
