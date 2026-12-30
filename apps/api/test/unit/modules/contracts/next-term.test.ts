import { describe, expect, it } from "vitest";
import { nextTerm } from "../../../../src/modules/contracts/build/next-term";

describe("the dates of a renewal", () => {
  it.each([
    ["a year", "2026-01-01", "2026-12-31", "2027-01-01", "2027-12-31"],
    ["a year into a leap year", "2027-03-01", "2028-02-29", "2028-03-01", "2029-02-28"],
    ["six months", "2026-01-15", "2026-07-14", "2026-07-15", "2027-01-14"],
    ["one month", "2026-01-01", "2026-01-31", "2026-02-01", "2026-02-28"],
    ["ten days", "2026-05-01", "2026-05-10", "2026-05-11", "2026-05-20"],
    ["a month and a half", "2026-01-01", "2026-02-15", "2026-02-16", "2026-04-02"],
  ])("follow %s", (_length, startsOn, endsOn, nextStart, nextEnd) => {
    expect(nextTerm(startsOn, endsOn)).toEqual({ startsOn: nextStart, endsOn: nextEnd });
  });
});
