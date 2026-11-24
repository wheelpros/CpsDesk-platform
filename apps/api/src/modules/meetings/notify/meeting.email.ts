import type { Locale } from "@cpsdesk/contracts";
import { renderEmail, type EmailBrand } from "../../../core/mail/email-layout";
import type { MailAttachment, OutgoingMail } from "../../../core/mail/mailer";

export type MeetingEvent =
  | "booked"
  | "proposed"
  | "moved"
  | "confirmed"
  | "declined"
  | "cancelled"
  | "requested"
  | "request_changed"
  | "withdrawn"
  | "picked";

type Copy = Record<
  MeetingEvent,
  { subject: (topic: string) => string; heading: (actor: string) => string }
>;

const EN: Copy = {
  booked: {
    subject: (t) => `Meeting booked: ${t}`,
    heading: (a) => `${a} booked a meeting with you`,
  },
  proposed: {
    subject: (t) => `Can you meet? ${t}`,
    heading: (a) => `${a} asks to meet. Confirm or decline in the portal`,
  },
  moved: { subject: (t) => `Meeting moved: ${t}`, heading: (a) => `${a} moved your meeting` },
  confirmed: {
    subject: (t) => `Meeting confirmed: ${t}`,
    heading: (a) => `${a} confirmed the meeting`,
  },
  declined: {
    subject: (t) => `Meeting declined: ${t}`,
    heading: (a) => `${a} declined the meeting`,
  },
  cancelled: {
    subject: (t) => `Meeting cancelled: ${t}`,
    heading: (a) => `${a} cancelled the meeting`,
  },
  requested: {
    subject: (t) => `Meeting request: ${t}`,
    heading: (a) => `${a} asked for a meeting`,
  },
  request_changed: {
    subject: (t) => `Meeting request changed: ${t}`,
    heading: (a) => `${a} changed their meeting request`,
  },
  withdrawn: {
    subject: (t) => `Meeting request withdrawn: ${t}`,
    heading: (a) => `${a} withdrew their meeting request`,
  },
  picked: { subject: (t) => `Time picked: ${t}`, heading: (a) => `${a} picked a time to meet` },
};

const AR: Copy = {
  booked: { subject: (t) => `تم حجز اجتماع: ${t}`, heading: (a) => `حجز ${a} اجتماعًا معك` },
  proposed: {
    subject: (t) => `هل يناسبك الاجتماع؟ ${t}`,
    heading: (a) => `يطلب ${a} اجتماعًا. أكّده أو اعتذر عنه من البوابة`,
  },
  moved: { subject: (t) => `تغيّر موعد الاجتماع: ${t}`, heading: (a) => `غيّر ${a} موعد اجتماعك` },
  confirmed: { subject: (t) => `تم تأكيد الاجتماع: ${t}`, heading: (a) => `أكّد ${a} الاجتماع` },
  declined: {
    subject: (t) => `تم الاعتذار عن الاجتماع: ${t}`,
    heading: (a) => `اعتذر ${a} عن الاجتماع`,
  },
  cancelled: { subject: (t) => `أُلغي الاجتماع: ${t}`, heading: (a) => `ألغى ${a} الاجتماع` },
  requested: { subject: (t) => `طلب اجتماع: ${t}`, heading: (a) => `طلب ${a} اجتماعًا` },
  request_changed: {
    subject: (t) => `تعديل طلب اجتماع: ${t}`,
    heading: (a) => `عدّل ${a} طلب الاجتماع`,
  },
  withdrawn: { subject: (t) => `سحب طلب اجتماع: ${t}`, heading: (a) => `سحب ${a} طلب الاجتماع` },
  picked: { subject: (t) => `تم اختيار موعد: ${t}`, heading: (a) => `اختار ${a} موعدًا للاجتماع` },
};

const LINES = {
  en: {
    when: "When",
    topic: "Topic",
    message: "Message",
    reason: "Reason",
    open: "Open the meeting",
  },
  ar: {
    when: "الموعد",
    topic: "الموضوع",
    message: "الرسالة",
    reason: "السبب",
    open: "فتح الاجتماع",
  },
} satisfies Record<Locale, unknown>;

/** The meeting's time in its own zone, named, so nobody has to guess which one. */
export function formatWhen(startsAt: Date, timeZone: string, locale: Locale): string {
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-u-nu-latn" : "en-GB", {
    dateStyle: "full",
    timeStyle: "short",
    timeZone,
  })
    .format(startsAt)
    .concat(` (${timeZone})`);
}

export interface MeetingEmailInput {
  event: MeetingEvent;
  locale: Locale;
  brand: EmailBrand;
  to: string;
  actor: string;
  topic: string;
  startsAt: Date;
  timeZone: string;
  message: string | null;
  url: string | null;
  invite: MailAttachment | null;
}

export function meetingEmail(input: MeetingEmailInput): OutgoingMail {
  const copy = (input.locale === "ar" ? AR : EN)[input.event];
  const lines = LINES[input.locale];
  const note = input.event === "cancelled" ? lines.reason : lines.message;
  const { html, text } = renderEmail({
    locale: input.locale,
    brand: input.brand,
    heading: copy.heading(input.actor),
    paragraphs: [
      `${lines.topic}: ${input.topic}`,
      `${lines.when}: ${formatWhen(input.startsAt, input.timeZone, input.locale)}`,
      ...(input.message ? [`${note}: ${input.message}`] : []),
    ],
    action: input.url ? { label: lines.open, url: input.url } : undefined,
  });
  return {
    fromName: input.brand.name,
    to: input.to,
    subject: copy.subject(input.topic),
    html,
    text,
    locale: input.locale,
    attachments: input.invite ? [input.invite] : undefined,
  };
}

const LINK_COPY = {
  en: {
    subject: (topic: string) => `Pick a time to meet: ${topic}`,
    heading: (host: string) => `${host} asks you to pick a time to meet`,
    action: "Pick a time",
    footnote: (until: string) =>
      `Times are open until ${until}. If the button doesn't work, open this address:`,
  },
  ar: {
    subject: (topic: string) => `اختر موعدًا للاجتماع: ${topic}`,
    heading: (host: string) => `يطلب منك ${host} اختيار موعد للاجتماع`,
    action: "اختيار موعد",
    footnote: (until: string) => `المواعيد متاحة حتى ${until}. إذا لم يعمل الزر فافتح هذا العنوان:`,
  },
} satisfies Record<Locale, unknown>;

export function bookingLinkEmail(input: {
  locale: Locale;
  brand: EmailBrand;
  to: string;
  host: string;
  topic: string;
  notes: string | null;
  durationMinutes: number;
  windowTo: string;
  url: string;
}): OutgoingMail {
  const copy = LINK_COPY[input.locale];
  const lines = LINES[input.locale];
  const minutes =
    input.locale === "ar" ? `${input.durationMinutes} دقيقة` : `${input.durationMinutes} minutes`;
  const { html, text } = renderEmail({
    locale: input.locale,
    brand: input.brand,
    heading: copy.heading(input.host),
    paragraphs: [
      `${lines.topic}: ${input.topic} (${minutes})`,
      ...(input.notes ? [input.notes] : []),
    ],
    action: { label: copy.action, url: input.url },
    footnote: copy.footnote(input.windowTo),
  });
  return {
    fromName: input.brand.name,
    to: input.to,
    subject: copy.subject(input.topic),
    html,
    text,
    locale: input.locale,
  };
}
