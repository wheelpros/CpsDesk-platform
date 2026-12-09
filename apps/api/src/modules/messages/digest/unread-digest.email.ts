import type { Locale } from "@cpsdesk/contracts";
import { renderEmail, type EmailBrand } from "../../../core/mail/email-layout";
import type { OutgoingMail } from "../../../core/mail/mailer";
import { DIGEST_COPY } from "./unread-digest.copy";

/** At most this many chats listed; the rest are summed up in one line. */
const CHATS_SHOWN = 5;

export interface DigestChat {
  name: string;
  unread: number;
  /** The newest message, already shortened. */
  preview: string;
}

/** Keeps names and previews in their own direction inside the other language. */
const isolate = (value: string) => `\u2068${value}\u2069`;

/** Same shape in every language; a deleted newest message leaves no preview. */
const chatLine = ({ name, unread, preview }: DigestChat) =>
  `${isolate(name)} (${unread})${preview ? `: ${isolate(preview)}` : ""}`;

interface DigestEmailInput {
  locale: Locale;
  brand: EmailBrand;
  to: string;
  /** The chats with unread messages, the latest first. */
  chats: DigestChat[];
  url: string;
}

/** Each unread chat with its count and newest message, and a link to Messages. */
export function unreadDigestEmail(input: DigestEmailInput): OutgoingMail {
  const { locale, brand, to, chats, url } = input;
  const copy = DIGEST_COPY[locale];
  const count = chats.reduce((sum, chat) => sum + chat.unread, 0);
  const hidden = chats.length - CHATS_SHOWN;
  const paragraphs = [
    ...chats.slice(0, CHATS_SHOWN).map(chatLine),
    ...(hidden > 0 ? [copy.more(hidden)] : []),
    copy.body,
  ];
  const body = renderEmail({
    locale,
    brand,
    heading: copy.subject(count),
    paragraphs,
    action: { label: copy.open, url },
    footnote: copy.footnote,
  });
  return { to, locale, fromName: brand.name, subject: copy.subject(count), ...body };
}
