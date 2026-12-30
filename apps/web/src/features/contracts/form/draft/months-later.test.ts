import { expect, it } from "vitest";
import { lastDayAfter } from "./months-later";

it.each([
  ["2027-01-01", 3, "2027-03-31"],
  ["2027-01-15", 12, "2028-01-14"],
  ["2027-08-31", 6, "2028-02-29"],
  ["2027-03-01", 6, "2027-08-31"],
])("ends a contract from %s after %i months on %s", (start, months, end) => {
  expect(lastDayAfter(start, months)).toBe(end);
});
