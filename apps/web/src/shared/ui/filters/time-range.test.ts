import { expect, it } from "vitest";
import { daysBefore } from "./time-range";

it("counts back across months and years", () => {
  expect(daysBefore("2026-03-01", 1)).toBe("2026-02-28");
  expect(daysBefore("2027-01-05", 6)).toBe("2026-12-30");
});
