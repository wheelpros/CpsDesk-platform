import type { Locale } from "@cpsdesk/contracts";
import { renderEmail, type EmailBrand } from "../../../mail/email-layout";
import type { OutgoingMail } from "../../../mail/mailer";
import { EMAIL_CHANGE_COPY } from "./email-change.copy";

export function emailChangeEmail(input: {
  locale: Locale;
  brand: EmailBrand;
  to: { email: string; name: string };
  url: string;
  days: number;
}): OutgoingMail {
  const copy = EMAIL_CHANGE_COPY[input.locale];
  const { html, text } = renderEmail({
    locale: input.locale,
    brand: input.brand,
    heading: copy.heading,
    paragraphs: copy.body(input.to.name, input.brand.name),
    action: { label: copy.action, url: input.url },
    footnote: copy.footnote(input.days),
  });
  return {
    fromName: input.brand.name,
    to: input.to.email,
    subject: copy.subject,
    html,
    text,
    locale: input.locale,
  };
}
