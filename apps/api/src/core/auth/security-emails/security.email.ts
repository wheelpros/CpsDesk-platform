import type { Locale } from "@cpsdesk/contracts";
import { renderEmail, type EmailBrand } from "../../mail/email-layout";
import type { OutgoingMail } from "../../mail/mailer";
import type { BrowserLabel } from "../devices/describe-browser";
import { SECURITY_COPY, type SecurityEvent } from "./security-email.copy";

export function securityEmail(input: {
  event: SecurityEvent;
  locale: Locale;
  brand: EmailBrand;
  to: { email: string; name: string };
  at: Date;
  timeZone: string;
  browser: BrowserLabel | null;
  url: string;
}): OutgoingMail {
  const copy = SECURITY_COPY[input.locale];
  const event = copy.events[input.event];
  // Told to the old address, which can't reset anything any more.
  const canReset = input.event !== "emailChanged";
  const { html, text } = renderEmail({
    locale: input.locale,
    brand: input.brand,
    heading: event.subject,
    paragraphs: [
      copy.greeting(input.to.name),
      event.body,
      `${copy.when}: ${formatAt(input.at, input.timeZone, input.locale)}`,
      ...(input.browser ? [`${copy.browser}: ${browserName(input.browser, input.locale)}`] : []),
      event.notYou,
    ],
    ...(canReset && { action: { label: copy.action, url: input.url }, footnote: copy.footnote }),
  });
  return {
    fromName: input.brand.name,
    to: input.to.email,
    subject: event.subject,
    html,
    text,
    locale: input.locale,
  };
}

function browserName({ browser, system }: BrowserLabel, locale: Locale): string {
  const copy = SECURITY_COPY[locale];
  if (browser && system) return copy.on(browser, system);
  return browser ?? system ?? copy.unknownBrowser;
}

function formatAt(at: Date, timeZone: string, locale: Locale): string {
  const when = new Intl.DateTimeFormat(locale, { dateStyle: "long", timeStyle: "short", timeZone });
  return `${when.format(at)} (${timeZone})`;
}
