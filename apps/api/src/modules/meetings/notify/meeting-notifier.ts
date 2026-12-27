import { Inject, Injectable } from "@nestjs/common";
import type { AgencyRow } from "@cpsdesk/db";
import { APP_CONFIG, webUrlOf, type AppConfig } from "../../../config";
import { agencyNameIn } from "../../../core/auth/account-tokens/agency-name";
import { MailService } from "../../../core/mail/mail.service";
import { PreferencesService } from "../../notifications/preferences/preferences.service";
import { NotificationRecorder } from "../../notifications/record/notification-recorder";
import { ClientHostsService } from "../client/client-hosts.service";
import { meetingInvite } from "./meeting-invite";
import { meetingEmail, type MeetingEvent } from "./meeting.email";
import {
  clientRecipients,
  hostRecipient,
  isSamePerson,
  teamRecipients,
  type Recipient,
} from "./meeting-recipients";
import { MeetingRecipientsRepository, type MeetingPeople } from "./meeting-recipients.repository";

/** Events that settle a meeting in someone's calendar, so they carry an invite. */
const INVITES: Partial<Record<MeetingEvent, "request" | "cancel">> = {
  booked: "request",
  moved: "request",
  handed_over: "cancel",
  host_assigned: "request",
  confirmed: "request",
  picked: "request",
  cancelled: "cancel",
};

/** A notice shows a line or two; the meeting itself has the whole note. */
const NOTE_EXCERPT_LENGTH = 200;
const excerptOf = (note: string) =>
  note.length > NOTE_EXCERPT_LENGTH ? `${note.slice(0, NOTE_EXCERPT_LENGTH).trimEnd()}…` : note;

/**
 * Tells the other side of a meeting what happened. Only people who can open
 * the meeting are emailed: on the client side whoever the meeting is with (the
 * account's owner when nobody was chosen) and whoever asked for it; on the team, the host, or while nobody hosts it the
 * client's team with calendar.use, or for a client nobody is assigned to the
 * staff who see unassigned requests. People with an account also get a
 * notification, and the email only if they want calendar news by email.
 * The audit log already records the change.
 */
@Injectable()
export class MeetingNotifier {
  constructor(
    private readonly people: MeetingRecipientsRepository,
    private readonly hosts: ClientHostsService,
    private readonly notifications: NotificationRecorder,
    private readonly preferences: PreferencesService,
    private readonly mail: MailService,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  /** Who on the client side hears about a meeting now. */
  async clientSide(agencyId: string, id: string, actorId: string): Promise<Recipient[]> {
    const found = await this.people.peopleOf(agencyId, id, actorId);
    return found ? clientRecipients(found, actorId) : [];
  }

  async clientAudience(agencyId: string, id: string, actorId: string) {
    return (await this.clientSide(agencyId, id, actorId)).map(({ userId, email }) => ({
      userId,
      email,
    }));
  }

  /** Something the team did, told to the client side. */
  async toClient(
    agency: AgencyRow,
    meetingId: string,
    event: MeetingEvent,
    actorUserId: string,
    note: string | null = null,
  ) {
    const found = await this.people.peopleOf(agency.id, meetingId, actorUserId);
    if (!found) return;
    await this.send(agency, found, event, clientRecipients(found, actorUserId), note);
  }

  /**
   * Staff changed a meeting. Someone new to it hears about it for the first
   * time, and whoever it was taken from hears it is no longer theirs.
   */
  async edited(agency: AgencyRow, meetingId: string, actorUserId: string, before: Recipient[]) {
    const found = await this.people.peopleOf(agency.id, meetingId, actorUserId);
    if (!found) return;
    const now = clientRecipients(found, actorUserId);
    const without = (all: Recipient[], others: Recipient[]) =>
      all.filter((one) => !others.some((other) => isSamePerson(one, other)));
    const joined = without(now, before);
    const invited = found.meeting.status === "pending" ? "proposed" : "booked";
    await this.send(agency, found, "moved", without(now, joined), null);
    await this.send(agency, found, invited, joined, null);
    await this.send(agency, found, "handed_over", without(before, now), null);
  }

  /** Someone else hosts it from now on: the client hears who, and the new host that it is theirs. */
  async hostChanged(agency: AgencyRow, meetingId: string, actorUserId: string) {
    const found = await this.people.peopleOf(agency.id, meetingId, actorUserId);
    if (!found?.host) return;
    const { host } = found;
    await this.send(
      agency,
      { ...found, actor: host },
      "new_host",
      clientRecipients(found, actorUserId),
      null,
    );
    if (host.id !== actorUserId) {
      await this.send(agency, found, "host_assigned", [hostRecipient(found.meeting, host)], null);
    }
  }

  /** Something the client side did, told to the team. */
  async toTeam(
    agency: AgencyRow,
    meetingId: string,
    event: MeetingEvent,
    actorUserId: string | null,
    note: string | null = null,
  ) {
    const found = await this.people.peopleOf(agency.id, meetingId, actorUserId);
    if (!found) return;
    const recipients = await teamRecipients(found, actorUserId, () =>
      this.hosts.answerers(agency.id, found.team),
    );
    await this.send(agency, found, event, recipients, note);
  }

  private async send(
    agency: AgencyRow,
    found: MeetingPeople,
    event: MeetingEvent,
    to: Recipient[],
    note: string | null,
  ) {
    if (to.length === 0) return;
    const { meeting, actor } = found;
    const actorName = actor?.name ?? meeting.guestName ?? agency.name;
    await this.notifications.notify(agency.id, {
      type: `meetings.${event}`,
      targetId: meeting.id,
      params: {
        topic: meeting.topic,
        actor: actorName,
        ...(meeting.startsAt && { startsAt: meeting.startsAt.toISOString() }),
        ...(meeting.timeZone && { timeZone: meeting.timeZone }),
        ...(note && { note: excerptOf(note) }),
      },
      recipientIds: to.map((recipient) => recipient.userId),
    });
    const emailed = await this.emailable(agency.id, to);
    this.email(agency, found, event, emailed, actorName, note);
  }

  /** Guests always; people with an account if they want calendar news by email. */
  private async emailable(agencyId: string, to: Recipient[]): Promise<Recipient[]> {
    const accounts = to.flatMap((r) => (r.userId ? [{ ...r, id: r.userId }] : []));
    const wanting = await this.preferences.wantingEmail(agencyId, accounts, "calendar");
    return [...to.filter((r) => !r.userId), ...wanting];
  }

  private email(
    agency: AgencyRow,
    { meeting, host }: MeetingPeople,
    event: MeetingEvent,
    to: Recipient[],
    actorName: string,
    note: string | null,
  ) {
    // One nobody has agreed to yet isn't in the client's calendar either.
    const isUnsettled = event === "host_assigned" && meeting.status !== "confirmed";
    const kind = isUnsettled ? undefined : INVITES[event];
    const { startsAt, durationMinutes, timeZone } = meeting;
    const invite =
      kind && startsAt && durationMinutes
        ? meetingInvite(
            {
              id: meeting.id,
              agencySubdomain: agency.subdomain,
              agencyName: agency.name,
              topic: meeting.topic,
              notes: meeting.notes,
              startsAt,
              durationMinutes,
              version: meeting.version,
              organizer: host ? { name: host.name, email: host.email } : null,
            },
            kind === "cancel",
          )
        : null;
    for (const recipient of to) {
      const locale = recipient.locale ?? agency.defaultLocale;
      this.mail.sendInBackground(
        agency.id,
        meetingEmail({
          event,
          locale,
          brand: { name: agencyNameIn(agency, locale), color: agency.brandColor },
          to: recipient.email,
          actor: actorName,
          topic: meeting.topic,
          when: startsAt && timeZone ? { startsAt, timeZone } : null,
          message: note,
          url: recipient.path ? webUrlOf(this.config, agency.subdomain, recipient.path) : null,
          invite,
        }),
      );
    }
  }
}
