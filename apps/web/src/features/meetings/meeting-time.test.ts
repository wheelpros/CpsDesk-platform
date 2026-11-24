import { describe, expect, it } from "vitest";
import { clockOf, dayOf, instantOf } from "./meeting-time";

describe("meeting times", () => {
  it("place an instant on its day and clock in a zone", () => {
    expect(dayOf("2026-12-01T22:30:00Z", "Asia/Riyadh")).toBe("2026-12-02");
    expect(clockOf("2026-12-01T22:30:00Z", "Asia/Riyadh")).toBe("01:30");
    expect(dayOf("2026-12-01T22:30:00Z", "Europe/London")).toBe("2026-12-01");
  });

  it("turn a day and a clock in a zone into an instant", () => {
    expect(new Date(instantOf("2026-12-02", "01:30", "Asia/Riyadh")).toISOString()).toBe(
      "2026-12-01T22:30:00.000Z",
    );
    expect(new Date(instantOf("2027-07-01", "09:00", "Europe/London")).toISOString()).toBe(
      "2027-07-01T08:00:00.000Z",
    );
  });
});
