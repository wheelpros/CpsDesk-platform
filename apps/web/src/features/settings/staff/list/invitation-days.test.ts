import { expect, it } from "vitest";
import { daysLeft } from "./invitation-days";

const now = new Date("2026-12-24T12:00:00Z");

it("counts the days an invitation has left, its last hours as a day", () => {
  expect(daysLeft("2026-12-31T12:00:00Z", now)).toBe(7);
  expect(daysLeft("2026-12-26T13:00:00Z", now)).toBe(3);
  expect(daysLeft("2026-12-24T13:00:00Z", now)).toBe(1);
});
