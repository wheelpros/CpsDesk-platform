import type { Locale } from "@cpsdesk/contracts";
import { renderEmail, type EmailBrand } from "../../mail/email-layout";
import type { OutgoingMail } from "../../mail/mailer";

const COPY = {
  en: {
    subject: "Reset your password",
    heading: "Reset your password",
    body: (name: string) => [
      `Hello ${name},`,
      "We received a request to reset the password for your account. Use the button below to choose a new one.",
      "If you didn't ask for this, you can ignore this email. Your password stays the same.",
    ],
    action: "Choose a new password",
    footnote: (minutes: number) =>
      `This link works once, for ${minutes} minutes. If the button doesn't work, open this address:`,
  },
  ar: {
    subject: "إعادة تعيين كلمة المرور",
    heading: "إعادة تعيين كلمة المرور",
    body: (name: string) => [
      `مرحبًا ${name}،`,
      "وصلنا طلب لإعادة تعيين كلمة مرور حسابك. استخدم الزر أدناه لاختيار كلمة مرور جديدة.",
      "إذا لم تطلب ذلك فتجاهل هذه الرسالة، ولن تتغير كلمة مرورك.",
    ],
    action: "اختيار كلمة مرور جديدة",
    footnote: (minutes: number) =>
      `يعمل هذا الرابط مرة واحدة خلال ${minutes} دقيقة. إذا لم يعمل الزر فافتح هذا العنوان:`,
  },
} satisfies Record<Locale, unknown>;

export function passwordResetEmail(input: {
  locale: Locale;
  brand: EmailBrand;
  to: { email: string; name: string };
  url: string;
  minutes: number;
}): OutgoingMail {
  const copy = COPY[input.locale];
  const { html, text } = renderEmail({
    locale: input.locale,
    brand: input.brand,
    heading: copy.heading,
    paragraphs: copy.body(input.to.name),
    action: { label: copy.action, url: input.url },
    footnote: copy.footnote(input.minutes),
  });
  return {
    fromName: input.brand.name,
    to: input.to.email,
    subject: copy.subject,
    html,
    text,
    locale: input.locale,
  };
}
