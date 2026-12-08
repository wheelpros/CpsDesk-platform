import { describe, expect, it } from "vitest";
import { allZones, momentIn, startOfDayIn } from "./time-zones";

describe("startOfDayIn", () => {
  it("finds the zone's own midnight, summer and winter", () => {
    expect(startOfDayIn("2026-11-26", "Europe/London").toISOString()).toBe(
      "2026-11-26T00:00:00.000Z",
    );
    expect(startOfDayIn("2026-11-26", "Africa/Cairo").toISOString()).toBe(
      "2026-11-25T22:00:00.000Z",
    );
    expect(startOfDayIn("2026-07-26", "Europe/London").toISOString()).toBe(
      "2026-07-25T23:00:00.000Z",
    );
  });
});

describe("momentIn", () => {
  it("reads a moment in a zone", () => {
    const londonMidnight = startOfDayIn("2026-11-26", "Europe/London");
    expect(momentIn(londonMidnight, "Africa/Cairo", "en-GB")).toBe("26 Nov 2026, 02:00");
  });
});

it("offers the zones people pick from", () => {
  expect(allZones()).toEqual(expect.arrayContaining(["Africa/Cairo", "Europe/London"]));
});
