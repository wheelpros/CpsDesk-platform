import type { Locale } from "@cpsdesk/contracts";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import type { MeetingPeople } from "./meeting-recipients.repository";

export interface Recipient {
  /** Null for a guest, who has no account and so only gets the email. */
  userId: string | null;
  email: string;
  name: string;
  locale: Locale | null;
  /** Where the button goes; null for a guest, who has no account. */
  path: string | null;
}

/** The person it's with, or the owner when nobody was chosen, and whoever asked for it. */
export function clientRecipients(
  { meeting, owner, attendee, requester }: MeetingPeople,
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
  const people = [attendee ?? owner, requester?.kind === "client" ? requester : null];
  return unique(people)
    .filter((p) => p.id !== actorUserId)
    .map((p) => person(p, `/?meeting=${meeting.id}`));
}

export const isSamePerson = (a: Recipient, b: Recipient) =>
  a.userId === b.userId && a.email === b.email;

/** Resolve the wider team only when the meeting has no named staff. */
export async function teamRecipients(
  found: MeetingPeople,
  actorUserId: string | null,
  answerersForTeam: () => Promise<UserRow[]>,
): Promise<Recipient[]> {
  const { meeting, host, requester } = found;
  const path = teamPath(meeting);
  const named = unique([host, requester?.kind === "staff" ? requester : null]);
  const answerers = named.length ? named : await answerersForTeam();
  return answerers
    .filter((p) => p.id !== actorUserId && p.status === "active")
    .map((p) => person(p, path));
}

export const hostRecipient = (meeting: { id: string }, host: UserRow): Recipient =>
  person(host, teamPath(meeting));

const teamPath = (meeting: { id: string }) => `/appointments?meeting=${meeting.id}`;

function person(user: UserRow, path: string): Recipient {
  return { userId: user.id, email: user.email, name: user.name, locale: user.locale, path };
}

function unique(people: (UserRow | null)[]): UserRow[] {
  const seen = new Map<string, UserRow>();
  for (const person of people) if (person && !seen.has(person.id)) seen.set(person.id, person);
  return [...seen.values()];
}
