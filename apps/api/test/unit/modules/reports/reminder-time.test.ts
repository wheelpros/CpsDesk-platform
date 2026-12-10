import { describe, expect, it } from "vitest";
import { reminderTime } from "../../../../src/modules/reports/notify/reminder-time";

describe("the due reminder", () => {
  it.each([
    ["2026-12-10", "Africa/Cairo", "2026-12-10T14:00:00.000Z"],
    ["2026-07-10", "Europe/London", "2026-07-10T15:00:00.000Z"],
    ["2026-12-10", "Pacific/Auckland", "2026-12-10T03:00:00.000Z"],
  ])("goes out at four on %s in %s", (day, zone, at) => {
    expect(reminderTime(day, zone).toISOString()).toBe(at);
  });
});
