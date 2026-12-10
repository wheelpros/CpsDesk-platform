import { describe, expect, it } from "vitest";
import { blankActivity } from "../../activities/activity-values";
import { draftProblems, ownInputOf, ownReportForm, ownValuesOf } from "./own-report-values";

const empty = ownValuesOf();
const written = { ...blankActivity(), title: "Call clients" };
const ready = { ...empty, title: "Monday", reviewerIds: ["sara"], activities: [written] };

const problemsOf = (values: unknown) =>
  ownReportForm.safeParse(values).error?.issues.map((issue) => issue.path.join(".")) ?? [];

describe("someone's own report", () => {
  it("can be sent with a title, a reviewer and an activity", () => {
    expect(problemsOf(ready)).toEqual([]);
    expect(problemsOf(empty)).toEqual(["title", "reviewerIds", "activities.0.title"]);
  });

  it("needs a priority once a challenge is written", () => {
    const endOfDay = { ...empty.endOfDay, challenges: "No prices yet" };
    expect(problemsOf({ ...ready, endOfDay })).toEqual(["endOfDay.challengePriority"]);
    expect(problemsOf({ ...ready, endOfDay: { ...endOfDay, challengePriority: "high" } })).toEqual(
      [],
    );
  });

  it("is kept as a draft with only a title, leaving out lines nobody wrote in", () => {
    const draft = { ...empty, title: "Monday" };
    expect(draftProblems(draft)).toEqual([]);
    expect(ownInputOf(draft).activities).toEqual([]);
  });

  it("asks for the title of an activity that has an outcome", () => {
    const activities = [written, { ...blankActivity(), outcome: "Two replied" }];
    expect(draftProblems({ ...empty, activities }).map(({ field }) => field)).toEqual([
      "title",
      "activities.1.title",
    ]);
  });
});
