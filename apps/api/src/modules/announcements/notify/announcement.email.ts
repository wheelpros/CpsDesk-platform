import type { Locale } from "@cpsdesk/contracts";
import { renderEmail, type EmailBrand } from "../../../core/mail/email-layout";
import type { OutgoingMail } from "../../../core/mail/mailer";

const COPY: Record<
  Locale,
  {
    subject: (title: string) => string;
    on: (date: string) => string;
    from: (name: string) => string;
    open: string;
  }
> = {
  en: {
    subject: (title) => `Announcement: ${title}`,
    on: (date) => `Date: ${date}`,
    from: (name) => `From ${name}`,
    open: "Open in the portal",
  },
  ar: {
    subject: (title) => `إعلان: ${title}`,
    on: (date) => `التاريخ: ${date}`,
    from: (name) => `من ${name}`,
    open: "فتح في البوابة",
  },
};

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
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-EG-u-nu-latn" : "en-GB", {
    dateStyle: "full",
    timeZone: "UTC",
  }).format(new Date(`${isoDate}T00:00:00Z`));
}

/** The announcement in full, so it reads the same in the inbox as in the portal. */
export function announcementEmail(input: AnnouncementEmailInput): OutgoingMail {
  const copy = COPY[input.locale];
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
