import ical, { ICalCalendarMethod, ICalEventStatus } from "ical-generator";
import type { MailAttachment } from "../../../core/mail/mailer";

export interface InviteFacts {
  id: string;
  agencySubdomain: string;
  agencyName: string;
  topic: string;
  notes: string | null;
  startsAt: Date;
  durationMinutes: number;
  version: number;
  organizer: { name: string; email: string } | null;
}

/**
 * An .ics invite that calendar apps add, move or remove as one event: the
 * uid stays the meeting's and the sequence follows its version.
 */
export function meetingInvite(facts: InviteFacts, cancelled = false): MailAttachment {
  const method = cancelled ? ICalCalendarMethod.CANCEL : ICalCalendarMethod.REQUEST;
  const calendar = ical({
    name: facts.agencyName,
    method,
    prodId: { company: "CpsDesk", product: "meetings" },
  });
  calendar.createEvent({
    id: `${facts.id}@${facts.agencySubdomain}.cpsdesk`,
    sequence: facts.version,
    start: facts.startsAt,
    end: new Date(facts.startsAt.getTime() + facts.durationMinutes * 60_000),
    summary: facts.topic,
    description: facts.notes ?? undefined,
    organizer: facts.organizer ?? undefined,
    status: cancelled ? ICalEventStatus.CANCELLED : ICalEventStatus.CONFIRMED,
  });
  return {
    filename: "invite.ics",
    content: calendar.toString(),
    contentType: `text/calendar; charset=utf-8; method=${method}`,
  };
}
