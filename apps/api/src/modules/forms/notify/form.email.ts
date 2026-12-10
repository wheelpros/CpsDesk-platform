import type { Locale } from "@cpsdesk/contracts";
import { renderEmail, type EmailBrand } from "../../../core/mail/email-layout";
import type { OutgoingMail } from "../../../core/mail/mailer";
import { FORM_COPY, type FormEvent } from "./form-copy";

export type { FormEvent };

interface FormEmailInput {
  event: FormEvent;
  locale: Locale;
  brand: EmailBrand;
  to: string;
  title: string;
  url: string;
}

/** Names the form and links to it. Questions and answers stay in the portal. */
export function formEmail({ event, locale, brand, to, title, url }: FormEmailInput): OutgoingMail {
  const copy = FORM_COPY[locale][event];
  const subject = copy.subject(title);
  const body = renderEmail({
    locale,
    brand,
    heading: subject,
    paragraphs: [copy.body(title)],
    action: { label: copy.open, url },
  });
  return { to, locale, fromName: brand.name, subject, ...body };
}
