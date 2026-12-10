import { describe, expect, it } from "vitest";
import { activeFilters, auditQueryOf, daysBefore } from "./tracking-search";

const TODAY = "2026-12-09";
const query = (search: Parameters<typeof auditQueryOf>[0]) =>
  auditQueryOf(search, TODAY, "Asia/Riyadh");

describe("tracking's filters", () => {
  it("counts back across months and years", () => {
    expect(daysBefore("2026-03-01", 1)).toBe("2026-02-28");
    expect(daysBefore("2027-01-05", 6)).toBe("2026-12-30");
  });

  it("turns each time range into days, today included", () => {
    expect(query({ time: "today" })).toMatchObject({ from: TODAY, to: TODAY });
    expect(query({ time: "week" })).toMatchObject({ from: "2026-12-03", to: TODAY });
    expect(query({ time: "month" })).toMatchObject({ from: "2026-11-10", to: TODAY });
    expect(query({ time: "custom", from: "2026-01-01" })).toMatchObject({
      from: "2026-01-01",
      to: undefined,
    });
  });

  it("ignores dates in the address unless the range is custom", () => {
    const asked = query({ from: "2026-01-01", to: "2026-01-02" });
    expect(asked.from).toBeUndefined();
    expect(asked.to).toBeUndefined();
  });

  it("asks for page one and no search when they are blank", () => {
    expect(query({ q: "   " })).toEqual({
      page: 1,
      q: undefined,
      person: undefined,
      area: undefined,
      client: undefined,
      via: undefined,
      tz: "Asia/Riyadh",
    });
  });

  it("counts the filters that are on, not the search or the page", () => {
    expect(activeFilters({ q: "x", page: 3 })).toBe(0);
    expect(activeFilters({ area: "clients", time: "week" })).toBe(2);
  });
});
