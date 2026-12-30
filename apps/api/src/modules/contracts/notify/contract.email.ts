import { INTL_LOCALES, type Locale } from "@cpsdesk/contracts";
import { renderEmail, type EmailBrand } from "../../../core/mail/email-layout";
import type { OutgoingMail } from "../../../core/mail/mailer";
import { CONTRACT_COPY, type ContractMessage } from "./contract-copy";

interface ContractEmailInput {
  message: ContractMessage;
  locale: Locale;
  brand: EmailBrand;
  to: string;
  url: string;
}

/** Names the contract and links to it. What it says stays in the portal. */
export function contractEmail(input: ContractEmailInput): OutgoingMail {
  const { message, locale, brand, to, url } = input;
  const copy = CONTRACT_COPY[locale][message.event];
  const words = {
    title: message.title,
    by: "by" in message ? message.by : "",
    day: "endsOn" in message ? dayIn(message.endsOn, locale) : "",
  };
  const subject = copy.subject(words);
  const body = renderEmail({
    locale,
    brand,
    heading: subject,
    paragraphs: [copy.body(words)],
    action: { label: copy.open, url },
  });
  return { to, locale, fromName: brand.name, subject, ...body };
}

const dayIn = (day: string, locale: Locale) =>
  new Intl.DateTimeFormat(INTL_LOCALES[locale], { dateStyle: "long", timeZone: "UTC" }).format(
    new Date(`${day}T00:00:00Z`),
  );
