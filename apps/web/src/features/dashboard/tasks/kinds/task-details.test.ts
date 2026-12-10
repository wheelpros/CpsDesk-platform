import type { MyWorkItem } from "@cpsdesk/contracts";
import { describe, expect, it } from "vitest";
import { taskKey, taskLink, taskSearchText } from "./task-details";

const report: MyWorkItem & { type: "report" } = {
  type: "report",
  reportId: "r1",
  title: "Week 50",
  authorName: "Lina Admin",
  stage: "review",
  dueDate: null,
  myStatus: "todo",
  overdue: false,
};

describe("a report among the tasks", () => {
  it("opens the report and is found by its author", () => {
    expect(taskKey(report)).toBe("r1");
    expect(taskLink(report)).toEqual({ to: "/activity-reports/$id", params: { id: "r1" } });
    expect(taskSearchText(report)).toBe("Week 50 Lina Admin");
  });

  it("is still found by its title once the author has left", () => {
    expect(taskSearchText({ ...report, authorName: null })).toBe("Week 50");
  });
});
