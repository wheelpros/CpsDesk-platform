import { describe, expect, it } from "vitest";
import { daysSince } from "./since";

describe("daysSince", () => {
  const at = (day: number, hour: number) => new Date(2026, 10, day, hour);

  it("counts calendar days, not 24-hour spans", () => {
    expect(daysSince(at(24, 23).toISOString(), at(25, 1))).toBe(1);
    expect(daysSince(at(25, 1).toISOString(), at(25, 23))).toBe(0);
    expect(daysSince(at(20, 12).toISOString(), at(25, 9))).toBe(5);
  });

  it("never goes negative when the clocks differ", () => {
    expect(daysSince(at(26, 0).toISOString(), at(25, 23))).toBe(0);
  });
});
