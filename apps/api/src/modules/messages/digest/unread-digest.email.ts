import type { Locale } from "@cpsdesk/contracts";
import { renderEmail, type EmailBrand } from "../../../core/mail/email-layout";
import type { OutgoingMail } from "../../../core/mail/mailer";

/** At most this many names in the email; the rest are "and others". */
const NAMES_SHOWN = 3;

interface Copy {
  subject: (count: number) => string;
  from: (names: string, more: boolean) => string;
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

const COPY: Record<Locale, Copy> = {
  en: {
    subject: (n) => `You have ${n === 1 ? "an unread message" : `${n} unread messages`}`,
    from: (names, more) => `From ${names}${more ? " and others" : ""}.`,
    body: "Sign in to read and reply.",
    open: "Open Messages",
    footnote: "You can turn these emails off from Notifications on the Messages page.",
  },
  ar: {
    subject: (n) => `لديك ${arabicMessages(n)}`,
    from: (names, more) => `من ${names}${more ? " وآخرين" : ""}.`,
    body: "سجّل الدخول لقراءتها والرد عليها.",
    open: "فتح الرسائل",
    footnote: "يمكنك إيقاف هذه الرسائل من «الإشعارات» في صفحة الرسائل.",
  },
};

interface DigestEmailInput {
  locale: Locale;
  brand: EmailBrand;
  to: string;
  count: number;
  /** Who the unread chats are with, the latest first. */
  names: string[];
  url: string;
}

/** Counts and names only, never the words: an inbox is not the portal. */
export function unreadDigestEmail(input: DigestEmailInput): OutgoingMail {
  const { locale, brand, to, count, names, url } = input;
  const copy = COPY[locale];
  const listed = names.slice(0, NAMES_SHOWN).join(locale === "ar" ? "، " : ", ");
  const body = renderEmail({
    locale,
    brand,
    heading: copy.subject(count),
    paragraphs: [copy.from(listed, names.length > NAMES_SHOWN), copy.body],
    action: { label: copy.open, url },
    footnote: copy.footnote,
  });
  return { to, locale, fromName: brand.name, subject: copy.subject(count), ...body };
}
