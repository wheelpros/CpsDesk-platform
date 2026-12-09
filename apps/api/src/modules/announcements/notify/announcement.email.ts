import { INTL_LOCALES, type Locale } from "@cpsdesk/contracts";
import { renderEmail, type EmailBrand } from "../../../core/mail/email-layout";
import type { OutgoingMail } from "../../../core/mail/mailer";
import { ANNOUNCEMENT_COPY } from "./announcement.copy";

interface AnnouncementEmailInput {
  locale: Locale;
  brand: EmailBrand;
  to: string;
  title: string;
  body: string;
  eventDate: string | null;
  sentBy: string;
  url: string;
}

function formatDay(isoDate: string, locale: Locale): string {
  return new Intl.DateTimeFormat(INTL_LOCALES[locale], {
    dateStyle: "full",
    timeZone: "UTC",
  }).format(new Date(`${isoDate}T00:00:00Z`));
}

/** The announcement in full, so it reads the same in the inbox as in the portal. */
export function announcementEmail(input: AnnouncementEmailInput): OutgoingMail {
  const copy = ANNOUNCEMENT_COPY[input.locale];
  const subject = copy.subject(input.title);
  const paragraphs = input.body.split(/\n+/).filter((line) => line.trim());
  if (input.eventDate) paragraphs.push(copy.on(formatDay(input.eventDate, input.locale)));
  paragraphs.push(copy.from(input.sentBy));
  const body = renderEmail({
    locale: input.locale,
    brand: input.brand,
    heading: input.title,
    paragraphs,
    action: { label: copy.open, url: input.url },
  });
  return { to: input.to, locale: input.locale, fromName: input.brand.name, subject, ...body };
}
