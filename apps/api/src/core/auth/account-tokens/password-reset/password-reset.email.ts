import type { Locale } from "@cpsdesk/contracts";
import { renderEmail, type EmailBrand } from "../../../mail/email-layout";
import type { OutgoingMail } from "../../../mail/mailer";
import { PASSWORD_RESET_COPY } from "./password-reset.copy";

export function passwordResetEmail(input: {
  locale: Locale;
  brand: EmailBrand;
  to: { email: string; name: string };
  url: string;
  minutes: number;
}): OutgoingMail {
  const copy = PASSWORD_RESET_COPY[input.locale];
  const { html, text } = renderEmail({
    locale: input.locale,
    brand: input.brand,
    heading: copy.heading,
    paragraphs: copy.body(input.to.name),
    action: { label: copy.action, url: input.url },
    footnote: copy.footnote(input.minutes),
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
