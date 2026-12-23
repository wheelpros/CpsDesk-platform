import { LOCALES, type Meeting } from "@cpsdesk/contracts";
import i18n from "i18next";
import { renderToStaticMarkup } from "react-dom/server";
import { afterAll, describe, expect, it } from "vitest";
import { applyLocale } from "@/shared/i18n/i18n";
import { isLive } from "./details/meeting-entries";
import { stateLabel } from "./details/meeting-labels";
import { meetingValuesOf } from "./form/meeting-form-schema";
import { useMeetingWhen } from "./use-meeting-when";

const asker = { id: "00000000-0000-4000-8000-000000000001", name: "Sam" };
const request = {
  topic: "Spring plan",
  notes: "Two ideas",
  startsAt: null,
  endsAt: null,
  durationMinutes: null,
  timeZone: null,
  status: "pending",
  requestedBy: "client",
  requester: asker,
  viewerState: "waiting_on_them",
  attendee: { kind: "client", id: asker.id, name: "Northwind", member: null },
} as Meeting;
const timed: Meeting = {
  ...request,
  startsAt: "2026-12-22T10:00:00.000Z",
  endsAt: "2026-12-22T10:45:00.000Z",
  durationMinutes: 45,
  timeZone: "UTC",
};

function When({ meeting }: { meeting: Meeting }) {
  return useMeetingWhen()(meeting);
}

describe("a client's request without a time", () => {
  afterAll(() => applyLocale("en"));

  it.each(LOCALES)("says it has none and waits for one, in %s", async (locale) => {
    await applyLocale(locale);
    expect(renderToStaticMarkup(<When meeting={request} />)).toBe(i18n.t("meetings.noTime"));
    expect(renderToStaticMarkup(<When meeting={timed} />)).toContain("45");
    const label = i18n.t("meetings.state.client.waiting_for_time");
    expect(stateLabel(request, "client", i18n.t, "Acme")).toBe(label);
    expect(stateLabel(timed, "client", i18n.t, "Acme")).not.toBe(label);
  });

  it("stays off the calendar until it has one", () => {
    expect([request, timed].filter(isLive)).toEqual([timed]);
  });

  it("fills the staff form with who asked, and starts from asking them to confirm", () => {
    expect(meetingValuesOf(request)).toMatchObject({
      mode: "proposal",
      client: { name: "Northwind" },
      member: asker,
      topic: "Spring plan",
      notes: "Two ideas",
      duration: 30,
    });
    expect(meetingValuesOf(timed)).toMatchObject({ member: null, duration: 45 });
  });
});
