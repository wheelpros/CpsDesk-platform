import { describe, expect, it } from "vitest";
import { dateToDay, dayToDate } from "./date-picker";

describe("date picker days", () => {
  it("reads a day as that same local calendar day", () => {
    const date = dayToDate("2026-03-01");
    expect([date.getFullYear(), date.getMonth(), date.getDate()]).toEqual([2026, 2, 1]);
  });

  it("writes a picked day back as YYYY-MM-DD", () => {
    expect(dateToDay(new Date(2026, 0, 9, 23, 59))).toBe("2026-01-09");
  });

  it("round-trips across a month end", () => {
    expect(dateToDay(dayToDate("2026-12-31"))).toBe("2026-12-31");
  });
});
