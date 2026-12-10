import type { Locale } from "@cpsdesk/contracts";
import { renderEmail, type EmailBrand } from "../../../core/mail/email-layout";
import type { OutgoingMail } from "../../../core/mail/mailer";
import { LEAD_COPY } from "./lead.copy";

interface LeadEmailInput {
  locale: Locale;
  brand: EmailBrand;
  to: string;
  title: string;
  name: string;
  url: string;
}

/** Names the lead and the inquiry, and links to the lead. The answers stay in the portal. */
export function leadEmail({ locale, brand, to, title, name, url }: LeadEmailInput): OutgoingMail {
  const copy = LEAD_COPY[locale];
  const subject = copy.subject(title);
  const body = renderEmail({
    locale,
    brand,
    heading: subject,
    paragraphs: [copy.body(name, title)],
    action: { label: copy.open, url },
  });
  return { to, locale, fromName: brand.name, subject, ...body };
}
