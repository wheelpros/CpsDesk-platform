import { INTL_LOCALES, type Locale } from "@cpsdesk/contracts";
import { renderEmail, type EmailBrand } from "../../../core/mail/email-layout";
import type { MailAttachment, OutgoingMail } from "../../../core/mail/mailer";
import { MEETING_COPY, type MeetingEvent } from "./meeting-copy";

export type { MeetingEvent };

/** The meeting's time in its own zone, named, so nobody has to guess which one. */
export function formatWhen(startsAt: Date, timeZone: string, locale: Locale): string {
  return new Intl.DateTimeFormat(INTL_LOCALES[locale], {
    dateStyle: "full",
    timeStyle: "short",
    timeZone,
  })
    .format(startsAt)
    .concat(` (${timeZone})`);
}

export interface MeetingEmailInput {
  event: MeetingEvent;
  locale: Locale;
  brand: EmailBrand;
  to: string;
  actor: string;
  topic: string;
  /** Null for a client's request that has no time yet. */
  when: { startsAt: Date; timeZone: string } | null;
  message: string | null;
  url: string | null;
  invite: MailAttachment | null;
}

export function meetingEmail(input: MeetingEmailInput): OutgoingMail {
  const { events, lines } = MEETING_COPY[input.locale];
  const copy = events[input.event];
  const note = input.event === "cancelled" ? lines.reason : lines.message;
  const { when } = input;
  const { html, text } = renderEmail({
    locale: input.locale,
    brand: input.brand,
    heading: copy.heading(input.actor),
    paragraphs: [
      `${lines.topic}: ${input.topic}`,
      ...(when ? [`${lines.when}: ${formatWhen(when.startsAt, when.timeZone, input.locale)}`] : []),
      ...(input.message ? [`${note}: ${input.message}`] : []),
    ],
    action: input.url ? { label: lines.open, url: input.url } : undefined,
  });
  return {
    fromName: input.brand.name,
    to: input.to,
    subject: copy.subject(input.topic),
    html,
    text,
    locale: input.locale,
    attachments: input.invite ? [input.invite] : undefined,
  };
}

export function bookingLinkEmail(input: {
  locale: Locale;
  brand: EmailBrand;
  to: string;
  host: string;
  topic: string;
  notes: string | null;
  durationMinutes: number;
  windowTo: string;
  url: string;
}): OutgoingMail {
  const { link: copy, lines, minutes: minutesOf } = MEETING_COPY[input.locale];
  const minutes = minutesOf(input.durationMinutes);
  const { html, text } = renderEmail({
    locale: input.locale,
    brand: input.brand,
    heading: copy.heading(input.host),
    paragraphs: [
      `${lines.topic}: ${input.topic} (${minutes})`,
      ...(input.notes ? [input.notes] : []),
    ],
    action: { label: copy.action, url: input.url },
    footnote: copy.footnote(input.windowTo),
  });
  return {
    fromName: input.brand.name,
    to: input.to,
    subject: copy.subject(input.topic),
    html,
    text,
    locale: input.locale,
  };
}
