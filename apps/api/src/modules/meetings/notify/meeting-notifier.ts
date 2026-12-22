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
import { clientRecipients, teamRecipients, type Recipient } from "./meeting-recipients";
import { MeetingRecipientsRepository, type MeetingPeople } from "./meeting-recipients.repository";

/** Events that settle a meeting in someone's calendar, so they carry an invite. */
const INVITES: Partial<Record<MeetingEvent, "request" | "cancel">> = {
  booked: "request",
  moved: "request",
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
 * the meeting are emailed: the client account's owner and whoever asked on
 * the client side; on the team, the host, or while nobody hosts it the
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

  async clientAudience(agencyId: string, id: string, actorId: string) {
    const found = await this.people.peopleOf(agencyId, id, actorId);
    return found
      ? clientRecipients(found, actorId).map(({ userId, email }) => ({ userId, email }))
      : [];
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
    const { meeting, actor } = found;
    const actorName = actor?.name ?? meeting.guestName ?? agency.name;
    await this.notifications.notify(agency.id, {
      type: `meetings.${event}`,
      targetId: meeting.id,
      params: {
        topic: meeting.topic,
        actor: actorName,
        startsAt: meeting.startsAt.toISOString(),
        timeZone: meeting.timeZone,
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
    const kind = INVITES[event];
    const invite = kind
      ? meetingInvite(
          {
            id: meeting.id,
            agencySubdomain: agency.subdomain,
            agencyName: agency.name,
            topic: meeting.topic,
            notes: meeting.notes,
            startsAt: meeting.startsAt,
            durationMinutes: meeting.durationMinutes,
            version: meeting.version,
            organizer: host ? { name: host.name, email: host.email } : null,
          },
          kind === "cancel",
        )
      : null;
    for (const recipient of to) {
      const locale = recipient.locale ?? agency.defaultLocale;
      this.mail.sendInBackground(
        meetingEmail({
          event,
          locale,
          brand: { name: agencyNameIn(agency, locale), color: agency.brandColor },
          to: recipient.email,
          actor: actorName,
          topic: meeting.topic,
          startsAt: meeting.startsAt,
          timeZone: meeting.timeZone,
          message: note,
          url: recipient.path ? webUrlOf(this.config, agency.subdomain, recipient.path) : null,
          invite,
        }),
      );
    }
  }
}
