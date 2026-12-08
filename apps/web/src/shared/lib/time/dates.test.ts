import { describe, expect, it } from "vitest";
import { dateLocaleOf, formatDate } from "./dates";

describe("formatDate", () => {
  it("writes the day, short month and year in the reading language", () => {
    expect(formatDate("2026-09-02T10:00:00Z", "en")).toBe("2 Sept 2026");
    expect(formatDate("2026-09-02T10:00:00Z", "ar")).toMatch(/^2 .+ 2026$/);
  });

  it("keeps Western digits in Arabic", () => {
    expect(dateLocaleOf("ar")).toBe("ar-EG-u-nu-latn");
    expect(formatDate("2026-11-21T10:00:00Z", "ar")).not.toMatch(/[٠-٩]/);
  });
});
