import type { Locale } from "@cpsdesk/contracts";
import { renderEmail, type EmailBrand } from "../../../core/mail/email-layout";
import type { OutgoingMail } from "../../../core/mail/mailer";
import { SHARE_COPY } from "./share.copy";

interface ShareEmailInput {
  locale: Locale;
  brand: EmailBrand;
  to: string;
  count: number;
  url: string;
}

/** Says how many files, never their names: an inbox is not the portal. */
export function shareEmail({ locale, brand, to, count, url }: ShareEmailInput): OutgoingMail {
  const copy = SHARE_COPY[locale];
  const body = renderEmail({
    locale,
    brand,
    heading: copy.heading(brand.name, count),
    paragraphs: [copy.body],
    action: { label: copy.open, url },
  });
  return { to, locale, fromName: brand.name, subject: copy.subject(brand.name, count), ...body };
}
