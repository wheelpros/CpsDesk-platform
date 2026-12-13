import type { Locale } from "@cpsdesk/contracts";
import { renderEmail, type EmailBrand } from "../../../mail/email-layout";
import type { OutgoingMail } from "../../../mail/mailer";
import { INVITATION_COPY } from "./invitation.copy";

export function invitationEmail(input: {
  locale: Locale;
  brand: EmailBrand;
  to: { email: string; name: string };
  inviter: string | null;
  url: string;
  days: number;
}): OutgoingMail {
  const copy = INVITATION_COPY[input.locale];
  const agency = input.brand.name;
  const { html, text } = renderEmail({
    locale: input.locale,
    brand: input.brand,
    heading: copy.heading(agency),
    paragraphs: copy.body(input.to.name, agency, input.inviter),
    action: { label: copy.action, url: input.url },
    footnote: copy.footnote(input.days),
  });
  return {
    fromName: agency,
    to: input.to.email,
    subject: copy.subject(agency),
    html,
    text,
    locale: input.locale,
  };
}
