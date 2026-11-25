import type { Locale } from "@cpsdesk/contracts";
import { renderEmail, type EmailBrand } from "../../../core/mail/email-layout";
import type { OutgoingMail } from "../../../core/mail/mailer";

interface Copy {
  subject: (agency: string, count: number) => string;
  heading: (agency: string, count: number) => string;
  body: string;
  open: string;
}

/** Arabic counts: one file, two, a few, many. */
function arabicFiles(count: number): string {
  if (count === 1) return "ملفًا";
  if (count === 2) return "ملفين";
  return count <= 10 ? `${count} ملفات` : `${count} ملفًا`;
}

const COPY: Record<Locale, Copy> = {
  en: {
    subject: (agency, n) => `${agency} shared ${n === 1 ? "a file" : `${n} files`} with you`,
    heading: (agency, n) => `${agency} shared ${n === 1 ? "a file" : `${n} files`} with you`,
    body: "Sign in to see and download what was shared with your team.",
    open: "Open Files",
  },
  ar: {
    subject: (agency, n) => `شارك معك ${agency} ${arabicFiles(n)}`,
    heading: (agency, n) => `شارك معك ${agency} ${arabicFiles(n)}`,
    body: "سجّل الدخول لعرض وتنزيل ما شورك مع فريقك.",
    open: "فتح الملفات",
  },
};

interface ShareEmailInput {
  locale: Locale;
  brand: EmailBrand;
  to: string;
  count: number;
  url: string;
}

/** Says how many files, never their names: an inbox is not the portal. */
export function shareEmail({ locale, brand, to, count, url }: ShareEmailInput): OutgoingMail {
  const copy = COPY[locale];
  const body = renderEmail({
    locale,
    brand,
    heading: copy.heading(brand.name, count),
    paragraphs: [copy.body],
    action: { label: copy.open, url },
  });
  return { to, locale, fromName: brand.name, subject: copy.subject(brand.name, count), ...body };
}
