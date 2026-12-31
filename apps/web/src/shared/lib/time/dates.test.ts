import { describe, expect, it } from "vitest";
import { dateLocaleOf, formatDate, formatDateTime, formatDay } from "./dates";

describe("formatDate", () => {
  it("writes the day, short month and year in the reading language", () => {
    expect(formatDate("2026-09-02T10:00:00Z", "en")).toBe("2 Sept 2026");
    expect(formatDate("2026-09-02T10:00:00Z", "ar")).toMatch(/^2 .+ 2026$/);
  });

  it("uses each language's own date order and month names", () => {
    expect(formatDate("2026-09-02T10:00:00Z", "fr")).toMatch(/^2 sept\.? 2026$/);
    expect(formatDate("2026-09-02T10:00:00Z", "de")).toMatch(/^2\. Sept\.? 2026$/);
    expect(formatDate("2026-09-02T10:00:00Z", "es")).toMatch(/^2 sept\.? 2026$/);
    expect(formatDate("2026-09-02T10:00:00Z", "it")).toMatch(/^2 set\.? 2026$/);
  });

  it("formats an unknown language tag as English", () => {
    expect(dateLocaleOf("ja")).toBe("en-GB");
    expect(dateLocaleOf("fr-CA")).toBe("fr-FR");
  });

  it("keeps Western digits in Arabic", () => {
    expect(dateLocaleOf("ar")).toBe("ar-EG-u-nu-latn");
    expect(formatDate("2026-11-21T10:00:00Z", "ar")).not.toMatch(/[٠-٩]/);
  });

  it("keeps a calendar day the same in every time zone", () => {
    expect(formatDay("2027-01-01", "en")).toBe("1 Jan 2027");
    expect(formatDay("2027-12-31", "de")).toBe("31. Dez. 2027");
  });
});

it("writes the time as well, in the zone it is asked for", () => {
  const late = "2026-12-31T22:30:00Z";
  expect(formatDateTime(late, "en", "Asia/Riyadh")).toBe("1 Jan 2027, 01:30");
  expect(formatDateTime(late, "en", "UTC")).toBe("31 Dec 2026, 22:30");
});
