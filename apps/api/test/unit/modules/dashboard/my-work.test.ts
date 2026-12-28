import { describe, expect, it } from "vitest";
import { presentMyWork } from "../../../../src/modules/dashboard/my-work/my-work-view";
import type {
  MyPhaseRow,
  MyTaskRows,
} from "../../../../src/modules/dashboard/my-work/my-work.repository";
import { isOverdue } from "../../../../src/modules/dashboard/work-order";

const row = (
  title: string,
  myStatus: MyPhaseRow["myStatus"],
  dueDate: string | null,
  projectId = "p1",
) =>
  ({
    phaseId: title,
    projectId,
    projectTitle: "Launch",
    clientName: "Northwind",
    title,
    dueDate,
    myStatus,
    requireEstimate: false,
    estimateMinutes: null,
    missing: [],
  }) satisfies MyPhaseRow;

const phasesOnly = (phases: MyPhaseRow[]): MyTaskRows => ({
  phases,
  posts: [],
  leads: [],
  reports: [],
  history: [],
});

const TODAY = "2026-11-23";
const NOW = new Date(`${TODAY}T12:00:00Z`);

describe("my work", () => {
  it("orders New, In progress, Done, then the soonest due with undated last", () => {
    const work = presentMyWork(
      phasesOnly([
        row("Finished", "done", "2026-01-01"),
        row("Undated", "todo", null),
        row("Later", "todo", "2026-12-30"),
        row("Started", "in_progress", "2026-12-01"),
        row("Sooner", "todo", "2026-11-25"),
      ]),
      NOW,
      TODAY,
    );
    expect(work.items.map((item) => item.title)).toEqual([
      "Sooner",
      "Later",
      "Undated",
      "Started",
      "Finished",
    ]);
  });

  it("counts by my status and the projects I'm on", () => {
    const work = presentMyWork(
      phasesOnly([
        row("a", "todo", null, "p1"),
        row("b", "done", null, "p1"),
        row("c", "todo", null, "p2"),
      ]),
      NOW,
      TODAY,
    );
    expect(work.counts).toEqual({ todo: 2, in_progress: 0, done: 1 });
    expect(work.projects).toBe(2);
  });

  it("flags what is past its due day and not done", () => {
    const work = presentMyWork(
      phasesOnly([
        row("late", "in_progress", "2026-11-22"),
        row("today", "todo", TODAY),
        row("done late", "done", "2026-01-01"),
        row("undated", "todo", null),
      ]),
      NOW,
      TODAY,
    );
    expect(work.items.filter((item) => item.overdue).map((item) => item.title)).toEqual(["late"]);
    expect(work.overdue).toBe(1);
  });
});

describe("my work across kinds", () => {
  it("puts posts and new leads among the phases, each with its type", () => {
    const work = presentMyWork(
      {
        ...phasesOnly([row("Phase", "in_progress", "2026-11-30")]),
        posts: [
          {
            postId: "post",
            title: "Late post",
            requireEstimate: true,
            estimateMinutes: null,
            clientName: null,
            dueDate: "2026-11-01",
            myStatus: "todo",
            missing: ["caption"],
          },
        ],
        leads: [{ leadId: "lead", title: "Sam Lee", inquiryId: "i", inquiryTitle: "Brief" }],
      },
      NOW,
      TODAY,
    );
    expect(work.items[0]).toMatchObject({ requireEstimate: true, missing: ["caption"] });
    expect(work.items.map((item) => [item.type, item.title, item.myStatus])).toEqual([
      ["content", "Late post", "todo"],
      ["inquiry", "Sam Lee", "todo"],
      ["phase", "Phase", "in_progress"],
    ]);
    expect(work.counts).toEqual({ todo: 2, in_progress: 1, done: 0 });
    expect(work.overdue).toBe(1);
    expect(work.projects).toBe(1);
  });
});

describe("isOverdue", () => {
  it("never counts a done phase or one with no date", () => {
    expect(isOverdue("todo", "2026-11-22", TODAY)).toBe(true);
    expect(isOverdue("done", "2026-11-22", TODAY)).toBe(false);
    expect(isOverdue("todo", null, TODAY)).toBe(false);
    expect(isOverdue("todo", TODAY, TODAY)).toBe(false);
  });
});
