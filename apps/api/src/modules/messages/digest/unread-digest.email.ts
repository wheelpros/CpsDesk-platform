import type { Locale } from "@cpsdesk/contracts";
import { renderEmail, type EmailBrand } from "../../../core/mail/email-layout";
import type { OutgoingMail } from "../../../core/mail/mailer";

/** At most this many chats listed; the rest are summed up in one line. */
const CHATS_SHOWN = 5;

export interface DigestChat {
  name: string;
  unread: number;
  /** The newest message, already shortened. */
  preview: string;
}

interface Copy {
  subject: (count: number) => string;
  more: (chats: number) => string;
  body: string;
  open: string;
  footnote: string;
}

/** Arabic counts: one message, two, a few, many. */
function arabicMessages(count: number): string {
  if (count === 1) return "رسالة غير مقروءة";
  if (count === 2) return "رسالتان غير مقروءتين";
  return count <= 10 ? `${count} رسائل غير مقروءة` : `${count} رسالة غير مقروءة`;
}

function arabicChats(count: number): string {
  if (count === 1) return "محادثة أخرى";
  if (count === 2) return "محادثتان أخريان";
  return count <= 10 ? `${count} محادثات أخرى` : `${count} محادثة أخرى`;
}

/** Keeps names and previews in their own direction inside the other language. */
const isolate = (value: string) => `\u2068${value}\u2069`;

/** Same shape in both languages; a deleted newest message leaves no preview. */
const chatLine = ({ name, unread, preview }: DigestChat) =>
  `${isolate(name)} (${unread})${preview ? `: ${isolate(preview)}` : ""}`;

const COPY: Record<Locale, Copy> = {
  en: {
    subject: (n) => `You have ${n === 1 ? "an unread message" : `${n} unread messages`}`,
    more: (n) => `And ${n === 1 ? "1 more chat" : `${n} more chats`}.`,
    body: "Sign in to read and reply.",
    open: "Open Messages",
    footnote: "You can turn these emails off from Notifications on the Messages page.",
  },
  ar: {
    subject: (n) => `لديك ${arabicMessages(n)}`,
    more: (n) => `و${arabicChats(n)}.`,
    body: "سجّل الدخول لقراءتها والرد عليها.",
    open: "فتح الرسائل",
    footnote: "يمكنك إيقاف هذه الرسائل من «الإشعارات» في صفحة الرسائل.",
  },
};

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
  const copy = COPY[locale];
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
