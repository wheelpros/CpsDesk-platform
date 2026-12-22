import { calledOffOf, type Meeting } from "@cpsdesk/contracts";
import { describe, expect, it } from "vitest";

const person = { id: "00000000-0000-4000-8000-000000000001", name: "Sam" };
const at = "2026-12-22T10:00:00.000Z";
const meeting = (over: Partial<Meeting>) =>
  ({
    status: "confirmed",
    answeredBy: null,
    answeredAt: null,
    attendeeMessage: null,
    cancelledBy: null,
    cancelledAt: null,
    cancelReason: null,
    ...over,
  }) as Meeting;

describe("why a meeting is off", () => {
  it("says nothing while it is still on", () => {
    expect(calledOffOf(meeting({}))).toBeNull();
    expect(calledOffOf(meeting({ status: "pending" }))).toBeNull();
  });

  it("reads the canceller and their reason, not the earlier answer", () => {
    const cancelled = meeting({
      status: "cancelled",
      cancelledBy: person,
      cancelledAt: at,
      cancelReason: "Ill",
      attendeeMessage: "See you then",
    });
    expect(calledOffOf(cancelled)).toEqual({ how: "cancelled", by: "Sam", at, reason: "Ill" });
  });

  it("reads a decline's answer, and copes with a cancellation nobody is recorded for", () => {
    const declined = meeting({ status: "declined", answeredBy: person, answeredAt: at });
    expect(calledOffOf(declined)).toEqual({ how: "declined", by: "Sam", at, reason: null });
    expect(calledOffOf(meeting({ status: "cancelled" }))).toMatchObject({ by: null, at: null });
  });
});
