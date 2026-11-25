import { describe, expect, it } from "vitest";
import { todayIn } from "./today-in";

describe("todayIn", () => {
  it("turns the day over where the zone is, not in UTC", () => {
    const justPastMidnightInCairo = new Date("2026-11-24T22:30:00Z");
    expect(todayIn("Africa/Cairo", justPastMidnightInCairo)).toBe("2026-11-25");
    expect(todayIn("UTC", justPastMidnightInCairo)).toBe("2026-11-24");
    expect(todayIn("America/New_York", justPastMidnightInCairo)).toBe("2026-11-24");
  });
});
