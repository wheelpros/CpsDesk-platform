import { describe, expect, it } from "vitest";
import {
  canSetContentStatus,
  CONTENT_ESTIMATE_MAX_MINUTES,
  myPostEstimateSchema,
  needsContentEstimate,
} from "@cpsdesk/contracts";

describe("a teammate's progress", () => {
  it("moves on or reopens, but never back to to do", () => {
    expect(canSetContentStatus({ status: "todo" }, "done")).toBe(true);
    expect(canSetContentStatus({ status: "done" }, "in_progress")).toBe(true);
    expect(canSetContentStatus({ status: "in_progress" }, "todo")).toBe(false);
  });

  it.each(["in_progress", "done"] as const)("needs a requested estimate before %s", (next) => {
    expect(needsContentEstimate({ requireEstimate: true, estimateMinutes: null }, next)).toBe(true);
    expect(needsContentEstimate({ requireEstimate: true, estimateMinutes: 30 }, next)).toBe(false);
    expect(needsContentEstimate({ requireEstimate: false, estimateMinutes: null }, next)).toBe(
      false,
    );
  });
});

describe("myPostEstimateSchema", () => {
  it("takes whole minutes within the supported range", () => {
    expect(myPostEstimateSchema.safeParse({ estimateMinutes: 90 }).success).toBe(true);
    for (const estimateMinutes of [0, -5, 1.5, null, "90", CONTENT_ESTIMATE_MAX_MINUTES + 1]) {
      expect(myPostEstimateSchema.safeParse({ estimateMinutes }).success).toBe(false);
    }
  });
});
