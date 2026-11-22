import type { Locale } from "@cpsdesk/contracts";
import { renderEmail, type EmailBrand } from "../../mail/email-layout";
import type { OutgoingMail } from "../../mail/mailer";

const COPY = {
  en: {
    subject: (agency: string) => `You're invited to ${agency}`,
    heading: (agency: string) => `Join ${agency}`,
    body: (name: string, agency: string, inviter: string | null) => [
      `Hello ${name},`,
      inviter
        ? `${inviter} invited you to ${agency}'s portal. Choose a password to set up your account.`
        : `You've been invited to ${agency}'s portal. Choose a password to set up your account.`,
    ],
    action: "Set up my account",
    footnote: (days: number) =>
      `This invitation works once, for ${days} days. If the button doesn't work, open this address:`,
  },
  ar: {
    subject: (agency: string) => `دعوة للانضمام إلى ${agency}`,
    heading: (agency: string) => `انضم إلى ${agency}`,
    body: (name: string, agency: string, inviter: string | null) => [
      `مرحبًا ${name}،`,
      inviter
        ? `دعاك ${inviter} إلى بوابة ${agency}. اختر كلمة مرور لإعداد حسابك.`
        : `وصلتك دعوة إلى بوابة ${agency}. اختر كلمة مرور لإعداد حسابك.`,
    ],
    action: "إعداد حسابي",
    footnote: (days: number) =>
      `تعمل هذه الدعوة مرة واحدة خلال ${days} أيام. إذا لم يعمل الزر فافتح هذا العنوان:`,
  },
} satisfies Record<Locale, unknown>;

export function invitationEmail(input: {
  locale: Locale;
  brand: EmailBrand;
  to: { email: string; name: string };
  inviter: string | null;
  url: string;
  days: number;
}): OutgoingMail {
  const copy = COPY[input.locale];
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
