import { describe, expect, it } from "vitest";
import { byDay, monthGrid, shiftMonth, today, weekStartFor, weekdayOrder } from "./calendar-grid";

describe("monthGrid", () => {
  it("starts on Monday in English", () => {
    const weeks = monthGrid("2026-11", weekStartFor("en"));
    // 1 November 2026 is a Sunday, so the first row starts on Monday 26 October.
    expect(weeks[0]![0]).toEqual({ date: "2026-10-26", day: 26, inMonth: false });
    expect(weeks[0]![6]).toEqual({ date: "2026-11-01", day: 1, inMonth: true });
    expect(weeks.at(-1)!.at(-1)!.date).toBe("2026-12-06");
    expect(weeks).toHaveLength(6);
  });

  it("starts on Saturday in Arabic", () => {
    const weeks = monthGrid("2026-11", weekStartFor("ar"));
    expect(weeks[0]![0]!.date).toBe("2026-10-31");
    expect(weeks[0]![1]!.date).toBe("2026-11-01");
    expect(weekdayOrder(6)).toEqual([6, 0, 1, 2, 3, 4, 5]);
  });

  it("covers whole weeks and every day of the month once", () => {
    for (const month of ["2026-02", "2027-02", "2026-03", "2028-02"]) {
      const days = monthGrid(month, 1).flat();
      expect(days.length % 7).toBe(0);
      const inMonth = days.filter((d) => d.inMonth).map((d) => d.day);
      expect(inMonth).toEqual(Array.from({ length: inMonth.length }, (_, i) => i + 1));
    }
  });
});

describe("month helpers", () => {
  it("move across years", () => {
    expect(shiftMonth("2026-12", 1)).toBe("2027-01");
    expect(shiftMonth("2026-01", -1)).toBe("2025-12");
  });

  it("read today in the local calendar", () => {
    expect(today(new Date(2026, 0, 5, 23, 59))).toBe("2026-01-05");
  });

  it("groups entries by their day", () => {
    const days = byDay([
      { date: "2026-01-02", id: "a" },
      { date: "2026-01-02", id: "b" },
      { date: "2026-01-03", id: "c" },
    ]);
    expect(days.get("2026-01-02")!.map((e) => e.id)).toEqual(["a", "b"]);
  });
});
