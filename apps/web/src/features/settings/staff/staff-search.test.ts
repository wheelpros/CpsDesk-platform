import { describe, expect, it } from "vitest";
import { activeFilters, isFiltered, staffFiltersOf, staffSearchSchema } from "./staff-search";

describe("staff search", () => {
  it("drops what the address got wrong and keeps the rest", () => {
    expect(
      staffSearchSchema.parse({ q: "sara", role: "owner", status: "expired", page: "0" }),
    ).toEqual({ q: "sara", status: "expired" });
  });

  it("asks the server for the filters under its own names", () => {
    const department = "7f9c2ba4-e88f-427d-a4ae-5d9a1c1f0b11";
    expect(staffFiltersOf({ q: "  ", role: "admin", department, page: 3 })).toEqual({
      search: undefined,
      role: "admin",
      departmentId: department,
      status: undefined,
    });
  });

  it("counts the filters, not the search or the page", () => {
    expect(activeFilters({ q: "sara", page: 2, role: "admin", status: "active" })).toBe(2);
    expect(isFiltered({ page: 2 })).toBe(false);
    expect(isFiltered({ q: "sara" })).toBe(true);
  });
});
