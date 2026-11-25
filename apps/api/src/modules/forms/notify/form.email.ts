import type { Locale } from "@cpsdesk/contracts";
import { renderEmail, type EmailBrand } from "../../../core/mail/email-layout";
import type { OutgoingMail } from "../../../core/mail/mailer";

export type FormEvent =
  "needs_review" | "released" | "changed" | "approved" | "returned" | "answered";

interface EventCopy {
  subject: (title: string) => string;
  body: (title: string) => string;
  open: string;
}

const COPY: Record<Locale, Record<FormEvent, EventCopy>> = {
  en: {
    needs_review: {
      subject: (title) => `Form to review: ${title}`,
      body: (title) => `“${title}” is waiting for your review before the client sees it.`,
      open: "Review the form",
    },
    released: {
      subject: (title) => `A form for you: ${title}`,
      body: (title) => `“${title}” is ready for you to fill in.`,
      open: "Open the form",
    },
    changed: {
      subject: (title) => `A form was updated: ${title}`,
      body: (title) => `“${title}” has changed. Answers you had started are kept where they fit.`,
      open: "Open the form",
    },
    approved: {
      subject: (title) => `Your form was approved: ${title}`,
      body: (title) => `“${title}” was approved and sent to the client.`,
      open: "Open the form",
    },
    returned: {
      subject: (title) => `Your form was returned: ${title}`,
      body: (title) => `“${title}” came back with a note. Open it to see what should change.`,
      open: "Open the form",
    },
    answered: {
      subject: (title) => `Form answered: ${title}`,
      body: (title) => `The client has sent their answers to “${title}”.`,
      open: "Read the answers",
    },
  },
  ar: {
    needs_review: {
      subject: (title) => `نموذج للمراجعة: ${title}`,
      body: (title) => `ينتظر «${title}» مراجعتك قبل أن يراه العميل.`,
      open: "مراجعة النموذج",
    },
    released: {
      subject: (title) => `نموذج لك: ${title}`,
      body: (title) => `«${title}» جاهز لتعبئته.`,
      open: "فتح النموذج",
    },
    changed: {
      subject: (title) => `حُدّث نموذج: ${title}`,
      body: (title) => `تغيّر «${title}». بقيت إجاباتك التي بدأتها حيث تناسب.`,
      open: "فتح النموذج",
    },
    approved: {
      subject: (title) => `قُبل نموذجك: ${title}`,
      body: (title) => `قُبل «${title}» وأُرسل إلى العميل.`,
      open: "فتح النموذج",
    },
    returned: {
      subject: (title) => `أُعيد نموذجك: ${title}`,
      body: (title) => `أُعيد «${title}» مع ملاحظة. افتحه لمعرفة المطلوب تعديله.`,
      open: "فتح النموذج",
    },
    answered: {
      subject: (title) => `أُجيب عن نموذج: ${title}`,
      body: (title) => `أرسل العميل إجاباته عن «${title}».`,
      open: "قراءة الإجابات",
    },
  },
};

interface FormEmailInput {
  event: FormEvent;
  locale: Locale;
  brand: EmailBrand;
  to: string;
  title: string;
  url: string;
}

/** Names the form and links to it. Questions and answers stay in the portal. */
export function formEmail({ event, locale, brand, to, title, url }: FormEmailInput): OutgoingMail {
  const copy = COPY[locale][event];
  const subject = copy.subject(title);
  const body = renderEmail({
    locale,
    brand,
    heading: subject,
    paragraphs: [copy.body(title)],
    action: { label: copy.open, url },
  });
  return { to, locale, fromName: brand.name, subject, ...body };
}
