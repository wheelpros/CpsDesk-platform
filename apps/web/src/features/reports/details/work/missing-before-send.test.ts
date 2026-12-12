import type { ActivityReport, ReportActivity, ReportPerson } from "@cpsdesk/contracts";
import { describe, expect, it } from "vitest";
import { dayValuesOf } from "../../day/day-values";
import { missingBeforeSend } from "./missing-before-send";

const sara = { id: "sara" } as ReportPerson;
const own = {
  activities: [{ id: "a1" } as ReportActivity],
  reviewers: [sara],
  requestedBy: null,
} as unknown as ActivityReport;
const day = dayValuesOf();

describe("what a report still needs before it is sent", () => {
  it("is nothing once it has an activity and a reviewer", () => {
    expect(missingBeforeSend(own, day)).toBeNull();
  });

  it("is an activity, or how pressing its challenge is", () => {
    expect(missingBeforeSend({ ...own, activities: [] }, day)).toBe("reports.activity.required");
    expect(missingBeforeSend(own, { ...day, challenges: "No prices" })).toBe(
      "reports.day.priorityRequired",
    );
  });

  it("is a reviewer on an own report only", () => {
    const left = { ...own, reviewers: [] };
    expect(missingBeforeSend(left, day)).toBe("reports.form.reviewersRequired");
    expect(missingBeforeSend({ ...left, requestedBy: sara }, day)).toBeNull();
  });
});
