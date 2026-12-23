import { LOCALES, type Locale } from "@cpsdesk/contracts";
import { describe, expect, it } from "vitest";
import { invitationEmail } from "../../../../src/core/auth/account-tokens/invitation/invitation.email";
import { passwordResetEmail } from "../../../../src/core/auth/account-tokens/password-reset/password-reset.email";
import {
  SECURITY_COPY,
  type SecurityEvent,
} from "../../../../src/core/auth/security-emails/security-email.copy";
import { securityEmail } from "../../../../src/core/auth/security-emails/security.email";
import type { OutgoingMail } from "../../../../src/core/mail/mailer";
import { announcementEmail } from "../../../../src/modules/announcements/notify/announcement.email";
import { formEmail } from "../../../../src/modules/forms/notify/form.email";
import { FORM_COPY, type FormEvent } from "../../../../src/modules/forms/notify/form-copy";
import { leadEmail } from "../../../../src/modules/inquiries/notify/lead.email";
import { shareEmail } from "../../../../src/modules/library/notify/share.email";
import { meetingEmail } from "../../../../src/modules/meetings/notify/meeting.email";
import {
  MEETING_COPY,
  type MeetingEvent,
} from "../../../../src/modules/meetings/notify/meeting-copy";
import { unreadDigestEmail } from "../../../../src/modules/messages/digest/unread-digest.email";

const brand = { name: "Acme", color: null };
const url = "https://acme.cpsdesk.test/open";
const SECURITY_EVENTS = Object.keys(SECURITY_COPY.en.events) as SecurityEvent[];
const FORM_EVENTS = Object.keys(FORM_COPY.en) as FormEvent[];
const MEETING_EVENTS = Object.keys(MEETING_COPY.en.events) as MeetingEvent[];

const EMAILS: Record<string, (locale: Locale) => OutgoingMail> = {
  invitation: (locale) =>
    invitationEmail({
      locale,
      brand,
      to: { email: "a@b.test", name: "Sam" },
      inviter: "Mona",
      url,
      days: 7,
    }),
  passwordReset: (locale) =>
    passwordResetEmail({ locale, brand, to: { email: "a@b.test", name: "Sam" }, url, minutes: 30 }),
  ...Object.fromEntries(
    SECURITY_EVENTS.map((event) => [
      `security.${event}`,
      (locale: Locale) =>
        securityEmail({
          event,
          locale,
          brand,
          to: { email: "a@b.test", name: "Sam" },
          at: new Date("2026-12-10T09:00:00Z"),
          timeZone: "Europe/Paris",
          browser: { browser: "Chrome", system: "Windows" },
          url,
        }),
    ]),
  ),
  announcement: (locale) =>
    announcementEmail({
      locale,
      brand,
      to: "a@b.test",
      title: "Launch",
      body: "Hello",
      eventDate: "2026-12-24",
      sentBy: "Mona",
      url,
    }),
  lead: (locale) => leadEmail({ locale, brand, to: "a@b.test", title: "Audit", name: "Sam", url }),
  share: (locale) => shareEmail({ locale, brand, to: "a@b.test", count: 3, url }),
  digest: (locale) =>
    unreadDigestEmail({
      locale,
      brand,
      to: "a@b.test",
      chats: [{ name: "Sam", unread: 2 }],
      url,
    }),
  ...Object.fromEntries(
    FORM_EVENTS.map((event) => [
      `form.${event}`,
      (locale: Locale) => formEmail({ event, locale, brand, to: "a@b.test", title: "Brief", url }),
    ]),
  ),
  ...Object.fromEntries(
    MEETING_EVENTS.map((event) => [
      `meeting.${event}`,
      (locale: Locale) =>
        meetingEmail({
          event,
          locale,
          brand,
          to: "a@b.test",
          actor: "Mona",
          topic: "Kick-off",
          when: { startsAt: new Date("2026-12-10T09:00:00Z"), timeZone: "Europe/Paris" },
          message: "See you",
          url,
          invite: null,
        }),
    ]),
  ),
};

describe.each(Object.entries(EMAILS))("the %s email", (_, build) => {
  it.each(LOCALES)("is written in %s, in its reading direction", (locale) => {
    const mail = build(locale);
    const dir = locale === "ar" ? "rtl" : "ltr";
    expect(mail.locale).toBe(locale);
    expect(mail.subject.trim()).not.toBe("");
    expect(mail.html).toContain(`<html lang="${locale}" dir="${dir}">`);
  });

  it("is not left in English in another language", () => {
    const english = build("en");
    for (const locale of LOCALES.filter((l) => l !== "en")) {
      const mail = build(locale);
      expect(mail.text, locale).not.toBe(english.text);
    }
  });
});
