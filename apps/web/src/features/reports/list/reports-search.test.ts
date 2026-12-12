import { describe, expect, it } from "vitest";
import { activeFilters, reportsSearchSchema, teamQueryOf } from "./reports-search";

const TODAY = "2026-12-10";

describe("the Team list's filters", () => {
  it("become a query, with time ranges counted back from today", () => {
    expect(teamQueryOf({ q: "  calls ", status: "overdue", time: "week" }, TODAY)).toEqual({
      page: 1,
      search: "calls",
      person: undefined,
      status: "overdue",
      from: "2026-12-04",
      to: TODAY,
    });
  });

  it("drop what the address can't mean", () => {
    const search = reportsSearchSchema.parse({
      tab: "nope",
      page: "0",
      status: "lost",
      person: "x",
    });
    expect(Object.values(search).filter(Boolean)).toEqual([]);
  });

  it("are counted without the search, the tab or the page", () => {
    expect(activeFilters({ tab: "team", q: "x", page: 2 })).toBe(0);
    expect(activeFilters({ status: "review", time: "today" })).toBe(2);
  });
});
