import { LOCALES, NOTIFICATION_KINDS, type NotificationType } from "@cpsdesk/contracts";
import { describe, expect, it } from "vitest";
import { notificationSentence } from "../../../../src/modules/notifications/deliver/notification-copy";

describe("the push line for a notice", () => {
  it("is written in the reader's language, with the title isolated", () => {
    const params = { title: "Brand survey", actor: "Mona" };
    expect(notificationSentence("forms.answered", params, "en")).toBe(
      "⁨Mona⁩ answered ⁨Brand survey⁩",
    );
    expect(notificationSentence("forms.answered", params, "ar")).toContain("أجاب");
  });

  it("is empty for a type the catalogue doesn't know", () => {
    expect(notificationSentence("toString" as NotificationType, {}, "en")).toBe("");
  });
});

describe("the push line in every language", () => {
  const params = {
    title: "Brief",
    actor: "Mona",
    topic: "Kick-off",
    phase: "Design",
    project: "Rebrand",
    inquiry: "Audit",
    name: "Sam",
    client: "Northwind",
    company: "Northwind",
    count: 2,
    startsAt: "2026-12-10T09:00:00Z",
    timeZone: "Europe/Paris",
  };

  it.each(LOCALES)("has a sentence for every notice in %s", (locale) => {
    for (const type of Object.keys(NOTIFICATION_KINDS) as NotificationType[]) {
      const line = notificationSentence(type, params, locale);
      expect(line, `${locale} ${type}`).not.toBe("");
      if (locale !== "en") {
        expect(line, `${locale} ${type}`).not.toBe(notificationSentence(type, params, "en"));
      }
    }
  });

  it.each(LOCALES)("leaves out the time of a request that has none, in %s", (locale) => {
    const untimed = { ...params, startsAt: undefined } as unknown as typeof params;
    for (const type of ["meetings.requested", "meetings.declined"] as const) {
      const line = notificationSentence(type, untimed, locale);
      expect(line).toContain("Kick-off");
      expect(line).not.toMatch(/undefined|[,،]\s*$|\s{2}/);
    }
  });

  it("writes the meeting time in the reader's own format", () => {
    const line = notificationSentence("meetings.booked", params, "de");
    expect(line).toContain("10.12.2026");
  });
});
