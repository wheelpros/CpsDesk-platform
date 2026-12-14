import { describe, expect, it } from "vitest";
import { estimateFromFields, formatEstimate, summarizeEstimates } from "./estimate-duration";

describe("content estimates", () => {
  it.each([
    ["", "15", 15],
    ["2", "", 120],
    ["۲۵", "١٥", 1515],
    ["1", "00", 60],
    ["", "", null],
    ["0", "0", null],
    ["1", "60", null],
    ["1.5", "", null],
    ["-1", "30", null],
    ["99999999999", "0", null],
  ])("parses hours %s and minutes %s", (hours, minutes, total) => {
    expect(estimateFromFields(hours, minutes)).toBe(total);
  });
  it("formats a duration beyond a day", () => {
    expect(formatEstimate(1515, "en")).toBe("25 hr 15 min");
  });
  it("totals submitted estimates and detects estimate requirements", () => {
    expect(
      summarizeEstimates([
        { requireEstimate: true, estimateMinutes: 75 },
        { requireEstimate: false, estimateMinutes: 90 },
        { requireEstimate: true, estimateMinutes: null },
        { requireEstimate: false, estimateMinutes: null },
      ]),
    ).toEqual({ total: 165, hasEstimates: true });
  });
});
