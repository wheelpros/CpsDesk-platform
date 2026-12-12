import { Inject, Injectable } from "@nestjs/common";
import type { Locale } from "@cpsdesk/contracts";
import type { AgencyRow } from "@cpsdesk/db";
import { APP_CONFIG, webUrlOf, type AppConfig } from "../../../config";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { agencyNameIn } from "../../../core/auth/account-tokens/agency-name";
import { MailService } from "../../../core/mail/mail.service";
import { PreferencesService } from "../../notifications/preferences/preferences.service";
import { NotificationRecorder } from "../../notifications/record/notification-recorder";
import { ClientHostsService } from "../client/client-hosts.service";
import { meetingInvite } from "./meeting-invite";
import { meetingEmail, type MeetingEvent } from "./meeting.email";
import { MeetingRecipientsRepository, type MeetingPeople } from "./meeting-recipients.repository";

/** Events that settle a meeting in someone's calendar, so they carry an invite. */
const INVITES: Partial<Record<MeetingEvent, "request" | "cancel">> = {
  booked: "request",
  moved: "request",
  confirmed: "request",
  picked: "request",
  cancelled: "cancel",
};

interface Recipient {
  /** Null for a guest, who has no account and so only gets the email. */
  userId: string | null;
  email: string;
  name: string;
  locale: Locale | null;
  /** Where the button goes; null for a guest, who has no account. */
  path: string | null;
}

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
    await this.send(agency, found, event, this.clientSide(found, actorUserId), note);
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
    await this.send(agency, found, event, await this.teamSide(agency.id, found, actorUserId), note);
  }

  private clientSide(
    { meeting, owner, requester }: MeetingPeople,
    actorUserId: string,
  ): Recipient[] {
    if (!meeting.clientAccountId) {
      return meeting.guestEmail
        ? [
            {
              userId: null,
              email: meeting.guestEmail,
              name: meeting.guestName ?? "",
              locale: null,
              path: null,
            },
          ]
        : [];
    }
    const people = [owner, requester?.kind === "client" ? requester : null];
    return unique(people)
      .filter((p) => p.id !== actorUserId)
      .map((p) => this.person(p, `/?meeting=${meeting.id}`));
  }

  private async teamSide(
    agencyId: string,
    found: MeetingPeople,
    actorUserId: string | null,
  ): Promise<Recipient[]> {
    const { meeting, host, requester, team } = found;
    const path = `/appointments?meeting=${meeting.id}`;
    const named = unique([host, requester?.kind === "staff" ? requester : null]);
    const answerers = named.length ? named : await this.hosts.answerers(agencyId, team);
    return answerers
      .filter((p) => p.id !== actorUserId && p.status === "active")
      .map((p) => this.person(p, path));
  }

  private person(user: UserRow, path: string): Recipient {
    return { userId: user.id, email: user.email, name: user.name, locale: user.locale, path };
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

function unique(people: (UserRow | null)[]): UserRow[] {
  const seen = new Map<string, UserRow>();
  for (const person of people) if (person && !seen.has(person.id)) seen.set(person.id, person);
  return [...seen.values()];
}
