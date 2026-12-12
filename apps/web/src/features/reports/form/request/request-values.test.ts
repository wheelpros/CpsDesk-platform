import type { ActivityReport } from "@cpsdesk/contracts";
import { describe, expect, it } from "vitest";
import { blankActivity } from "../../activities/activity-values";
import { planOf, requestForm, requestValuesOf } from "./request-values";

const today = "2026-12-10";
const activities = [{ ...blankActivity(), title: "Call clients", details: "Three of them" }];
const ready = { ...requestValuesOf({ today }), title: "Monday", personIds: ["omar"], activities };

const problemsOf = (values: unknown, report?: ActivityReport) =>
  requestForm({ today, report })
    .safeParse(values)
    .error?.issues.map((issue) => issue.path.join(".")) ?? [];

describe("a report request", () => {
  it("is due today unless another day is chosen", () => {
    expect(ready.dueDate).toBe(today);
    expect(problemsOf(ready)).toEqual([]);
  });

  it("needs a title, a person, a day still to come and what to do", () => {
    const values = { ...requestValuesOf({ today }), dueDate: "2026-12-09" };
    expect(problemsOf(values)).toEqual(["title", "personIds", "dueDate", "activities.0.title"]);
  });

  it("keeps its past due day while its plan is edited, but can't move to another", () => {
    const report = { dueDate: "2026-12-08" } as ActivityReport;
    const plan = { ...ready, personIds: [] };
    expect(problemsOf({ ...plan, dueDate: "2026-12-08" }, report)).toEqual([]);
    expect(problemsOf({ ...plan, dueDate: "2026-12-09" }, report)).toEqual(["dueDate"]);
  });

  it("sends only what to do, without status or outcome", () => {
    expect(planOf(ready).activities).toEqual([
      { id: undefined, title: "Call clients", details: "Three of them" },
    ]);
  });
});
