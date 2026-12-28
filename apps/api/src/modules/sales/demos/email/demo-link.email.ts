import type { DemoLink } from "@cpsdesk/contracts";
import { renderEmail, type EmailBrand } from "../../../../core/mail/email-layout";
import type { OutgoingMail } from "../../../../core/mail/mailer";

/** The desk writes in English only. */
const LOCALE = "en";

interface DemoLinkLetter {
  brand: EmailBrand;
  to: string;
  link: DemoLink;
  url: string;
  timeZone: string;
}

export function demoLinkEmail({ brand, to, link, url, timeZone }: DemoLinkLetter): OutgoingMail {
  const lastDay = new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeZone }).format(
    new Date(link.endsAt),
  );
  // Sent again to someone already looking around, the days are counting.
  const isOpened = link.state === "active";
  const days = link.days === 1 ? "1 day" : `${link.days} days`;
  const { html, text } = renderEmail({
    locale: LOCALE,
    brand,
    heading: "Your private demo is ready",
    paragraphs: [
      `Hello ${link.visitorName},`,
      `We made a private CpsDesk demo for ${link.company}. It is filled with sample data, so look around and try things out.`,
      isOpened
        ? `It stays open until ${lastDay}.`
        : `It stays open for ${days} from the moment you first open it.`,
    ],
    action: { label: "Open my demo", url },
    footnote: `${isOpened ? "" : `Open it by ${lastDay}. `}The link is personal, so please keep it to yourself.`,
  });
  return {
    fromName: brand.name,
    to,
    subject: "Your private CpsDesk demo is ready",
    html,
    text,
    locale: LOCALE,
  };
}
