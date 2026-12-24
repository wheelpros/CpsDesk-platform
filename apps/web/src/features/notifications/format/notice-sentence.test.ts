import { describe, expect, it } from "vitest";
import { sentenceKeyOf } from "./notice-sentence";

describe("a notice's sentence", () => {
  it("leaves the time out only for a meeting request that has none", () => {
    const startsAt = "2026-12-11T08:00:00.000Z";
    expect(sentenceKeyOf({ type: "meetings.requested", params: { topic: "Spring" } })).toBe(
      "notifications.kinds.meetings.requested_untimed",
    );
    expect(sentenceKeyOf({ type: "meetings.requested", params: { startsAt } })).toBe(
      "notifications.kinds.meetings.requested",
    );
    expect(sentenceKeyOf({ type: "forms.approved", params: { title: "Brief" } })).toBe(
      "notifications.kinds.forms.approved",
    );
  });
});
