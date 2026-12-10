import type { ActivityReport } from "@cpsdesk/contracts";
import { describe, expect, it } from "vitest";
import { changesAsked, reviewForm, reviewInputOf, reviewValuesOf } from "./review-values";

const report = { activities: [{ id: "a1" }, { id: "a2" }] } as ActivityReport;
const approved = reviewValuesOf(report);
const withChanges = (feedback: string) => ({
  ...approved,
  verdicts: [approved.verdicts[0]!, { activityId: "a2", result: "changes" as const, feedback }],
});

describe("a review", () => {
  it("approves every activity unless changes are asked for", () => {
    expect(changesAsked(approved)).toBe(0);
    expect(reviewForm.safeParse(approved).success).toBe(true);
    expect(changesAsked(withChanges("Add dates"))).toBe(1);
  });

  it("needs to say what should change", () => {
    const result = reviewForm.safeParse(withChanges("  "));
    expect(result.error?.issues[0]?.path).toEqual(["verdicts", 1, "feedback"]);
  });

  it("leaves out feedback on an approved activity", () => {
    const changedMind = { activityId: "a1", result: "approved" as const, feedback: "Never mind" };
    expect(reviewInputOf({ verdicts: [changedMind], note: "Thanks" }, 3)).toEqual({
      verdicts: [{ activityId: "a1", result: "approved" }],
      note: "Thanks",
      version: 3,
    });
  });
});
