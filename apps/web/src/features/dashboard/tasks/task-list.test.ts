import { describe, expect, it } from "vitest";
import { byFilter, filterCounts, groupByStatus } from "./task-list";

type Status = "todo" | "in_progress" | "done";
const items = (statuses: Status[]) => statuses.map((status, i) => ({ id: i, status }));
const statusOf = (item: { status: Status }) => item.status;

describe("task list helpers", () => {
  it("counts every status and the whole list", () => {
    expect(filterCounts(items(["todo", "done", "todo"]), statusOf)).toEqual({
      all: 3,
      todo: 2,
      in_progress: 0,
      done: 1,
    });
  });

  it("filters by one status, or keeps all", () => {
    const list = items(["todo", "done", "todo"]);
    expect(byFilter(list, "todo", statusOf).map((i) => i.id)).toEqual([0, 2]);
    expect(byFilter(list, "all", statusOf)).toHaveLength(3);
  });

  it("groups a page's rows by status in the list's order", () => {
    const groups = groupByStatus(items(["done", "todo", "done"]), statusOf);
    expect(groups.map((g) => [g.status, g.rows.map((r) => r.id)])).toEqual([
      ["todo", [1]],
      ["done", [0, 2]],
    ]);
  });
});
