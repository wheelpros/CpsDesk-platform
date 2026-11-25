import { ConflictException, Injectable } from "@nestjs/common";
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
import type { UserRow } from "../../core/auth/sessions.repository";
import { isUuid, notFound } from "../../core/http/not-found";
import { ClientsService } from "../clients/clients.service";
import { cantDoThat, clashError, STALE_MEETING, timeHasPassed } from "./meeting-errors";
import { canAnswer, canCancel, canEdit } from "./meeting-rules";
import { countsOf, toMeeting } from "./meeting-view";
import { MeetingViewerService, type MeetingViewer } from "./meeting-viewer";
import { MeetingsRepository, type MeetingRecord, type MeetingWrite } from "./meetings.repository";
import { MeetingNotifier } from "./notify/meeting-notifier";
import { rangeOf } from "./time";

/** The staff side of meetings: the Appointments page and its dialogs. */
@Injectable()
export class MeetingsService {
  constructor(
    private readonly viewers: MeetingViewerService,
    private readonly meetings: MeetingsRepository,
    private readonly clients: ClientsService,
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
    return { items, counts: countsOf(items.filter((m) => new Date(m.startsAt) > now)) };
  }

  async read(agencyId: string, user: UserRow, id: string): Promise<Meeting> {
    const viewer = await this.viewers.booker(agencyId, user);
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
        ? { clientAccountId: await this.clientId(agency.id, user, input.attendee.clientAccountId) }
        : { guestName: input.attendee.name, guestEmail: input.attendee.email };
    const direct = input.mode === "direct";
    const { durationMinutes } = input;
    const outcome = await this.meetings.insert(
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
    await applyChange(this.meetings, agency.id, id, input.version, {
      change: { topic, notes, startsAt, durationMinutes, timeZone },
      action: "meeting.edit",
      actor,
      needs:
        hostUserId && !input.force ? { hostUserId, startsAt, durationMinutes, exceptId: id } : null,
    });
    await this.notifier.toClient(agency, id, "moved", viewer.id);
    return this.read(agency.id, user, id);
  }

  async answer(agency: AgencyRow, user: UserRow, id: string, input: AnswerMeeting, actor: Actor) {
    const viewer = await this.viewers.booker(agency.id, user);
    const meeting = await visibleMeeting(this.meetings, agency.id, viewer, id);
    if (!canAnswer(viewer, meeting, new Date())) throw cantDoThat();
    const confirmed = input.answer === "confirm";
    const hostUserId = meeting.hostUserId ?? viewer.id;
    const { startsAt, durationMinutes } = meeting;
    await applyChange(this.meetings, agency.id, id, input.version, {
      change: {
        status: confirmed ? "confirmed" : "declined",
        hostUserId: confirmed ? hostUserId : meeting.hostUserId,
        answeredByUserId: viewer.id,
        answeredAt: new Date(),
        attendeeMessage: input.message,
      },
      action: `meeting.${input.answer}`,
      actor,
      needs:
        confirmed && !input.force ? { hostUserId, startsAt, durationMinutes, exceptId: id } : null,
    });
    await this.notifier.toClient(
      agency,
      id,
      confirmed ? "confirmed" : "declined",
      viewer.id,
      input.message,
    );
    return this.read(agency.id, user, id);
  }

  async cancel(agency: AgencyRow, user: UserRow, id: string, input: CancelMeeting, actor: Actor) {
    const viewer = await this.viewers.booker(agency.id, user);
    const meeting = await visibleMeeting(this.meetings, agency.id, viewer, id);
    if (!canCancel(viewer, meeting, new Date())) throw cantDoThat();
    await applyChange(this.meetings, agency.id, id, input.version, {
      change: { status: "cancelled", cancelReason: input.reason },
      action: "meeting.cancel",
      actor,
    });
    await this.notifier.toClient(agency, id, "cancelled", viewer.id, input.reason);
    return this.read(agency.id, user, id);
  }

  /** A client the booker sees: on their team, or any with clients.view_all. */
  private async clientId(agencyId: string, user: UserRow, clientAccountId: string) {
    return (await this.clients.visible(agencyId, user, clientAccountId)).account.id;
  }
}

/* Shared with the client side, which reads and writes through the same rules. */

export async function listOf(
  meetings: MeetingsRepository,
  agencyId: string,
  viewer: MeetingViewer,
  query: MeetingsQuery,
): Promise<MeetingList> {
  const now = new Date();
  const { from, to } = rangeOf(query);
  const [inRange, open] = await Promise.all([
    meetings.between(agencyId, viewer, from, to),
    meetings.upcoming(agencyId, viewer, now),
  ]);
  return {
    items: inRange.map((row) => toMeeting(row, viewer, now)),
    counts: countsOf(open.map((row) => toMeeting(row, viewer, now))),
  };
}

export async function upcomingOf(
  meetings: MeetingsRepository,
  agencyId: string,
  viewer: MeetingViewer,
): Promise<MeetingList> {
  const now = new Date();
  const items = (await meetings.upcoming(agencyId, viewer, now)).map((row) =>
    toMeeting(row, viewer, now),
  );
  return { items, counts: countsOf(items) };
}

export async function visibleMeeting(
  meetings: MeetingsRepository,
  agencyId: string,
  viewer: MeetingViewer,
  id: string,
): Promise<MeetingRecord> {
  const meeting = isUuid(id) ? await meetings.find(agencyId, viewer, id) : null;
  if (!meeting) throw notFound();
  return meeting;
}

export async function applyChange(
  meetings: MeetingsRepository,
  agencyId: string,
  id: string,
  version: number,
  write: MeetingWrite,
) {
  const outcome = await meetings.change(agencyId, id, version, write);
  if (outcome.kind === "clash") throw clashError(outcome.clashes);
  if (outcome.kind === "stale") throw new ConflictException(STALE_MEETING);
}

export function futureInstant(value: string): Date {
  const at = new Date(value);
  if (at <= new Date()) throw timeHasPassed();
  return at;
}
