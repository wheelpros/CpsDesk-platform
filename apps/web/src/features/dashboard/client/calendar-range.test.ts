import { describe, expect, it } from "vitest";
import { CALENDAR_MAX_DAYS } from "@cpsdesk/contracts";
import { addDays, rangeOf, shiftDay, startOfWeek, weekOf } from "./calendar-range";

const MONDAY = 1;
const SATURDAY = 6;
const daysIn = ({ from, to }: { from: string; to: string }) =>
  (Date.parse(to) - Date.parse(from)) / 86_400_000 + 1;

describe("calendar range", () => {
  it("adds days across months and years", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
  });

  it("starts the week on Monday in English and Saturday in Arabic", () => {
    // 23 November 2026 is a Monday.
    expect(startOfWeek("2026-11-25", MONDAY)).toBe("2026-11-23");
    expect(startOfWeek("2026-11-25", SATURDAY)).toBe("2026-11-21");
    expect(startOfWeek("2026-11-21", SATURDAY)).toBe("2026-11-21");
    expect(weekOf("2026-11-25", MONDAY)).toHaveLength(7);
    expect(weekOf("2026-11-25", MONDAY).at(-1)).toBe("2026-11-29");
  });

  it("covers one day, one week, or the month's whole weeks", () => {
    expect(rangeOf("day", "2026-11-25", MONDAY)).toEqual({ from: "2026-11-25", to: "2026-11-25" });
    expect(rangeOf("week", "2026-11-25", MONDAY)).toEqual({
      from: "2026-11-23",
      to: "2026-11-29",
    });
    expect(rangeOf("month", "2026-11-25", MONDAY)).toEqual({
      from: "2026-10-26",
      to: "2026-12-06",
    });
  });

  it("never asks for more days than the API answers", () => {
    for (const month of ["2026-02", "2026-03", "2026-08", "2027-05"]) {
      for (const weekStart of [MONDAY, SATURDAY]) {
        expect(daysIn(rangeOf("month", `${month}-15`, weekStart))).toBeLessThanOrEqual(
          CALENDAR_MAX_DAYS,
        );
      }
    }
  });

  it("steps by a day, a week, or to the first of a month", () => {
    expect(shiftDay("day", "2026-11-30", 1)).toBe("2026-12-01");
    expect(shiftDay("week", "2026-11-25", -1)).toBe("2026-11-18");
    expect(shiftDay("month", "2026-11-25", 1)).toBe("2026-12-01");
    expect(shiftDay("month", "2026-01-25", -1)).toBe("2025-12-01");
  });
});
