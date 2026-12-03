import { describe, expect, it } from "vitest";
import { buildTrend } from "../../../../src/modules/dashboard/trend/build-trend";
import { timeline } from "../../../../src/modules/dashboard/trend/timeline";
import { startOfWeek, trendPoints } from "../../../../src/modules/dashboard/trend/weeks";
import { teamTimelines } from "../../../../src/modules/dashboard/team-work/team-trend";
import type { TeamPhaseRow } from "../../../../src/modules/dashboard/team-work/team-work.repository";

// Wednesday 25 November 2026, noon UTC: this week began on Monday the 23rd.
const NOW = new Date("2026-11-25T12:00:00Z");
const TODAY = "2026-11-25";
const at = (iso: string) => new Date(`${iso}T10:00:00Z`);

describe("trend weeks", () => {
  it("starts the week on Monday", () => {
    expect(startOfWeek(NOW).toISOString()).toBe("2026-11-23T00:00:00.000Z");
    expect(startOfWeek(new Date("2026-11-29T23:00:00Z")).toISOString()).toBe(
      "2026-11-23T00:00:00.000Z",
    );
  });

  it("ends seven past weeks on their Sundays, then now", () => {
    const points = trendPoints(NOW, TODAY);
    expect(points).toHaveLength(8);
    expect(points.map((p) => p.day)).toEqual([
      "2026-10-11",
      "2026-10-18",
      "2026-10-25",
      "2026-11-01",
      "2026-11-08",
      "2026-11-15",
      "2026-11-22",
      "2026-11-25",
    ]);
    expect(points[6]!.at.toISOString()).toBe("2026-11-22T23:59:59.999Z");
    expect(points[7]!.weekStart.toISOString()).toBe("2026-11-23T00:00:00.000Z");
  });
});

describe("a status timeline", () => {
  it("answers the latest status set by then, and nothing before the first", () => {
    const statusAt = timeline([
      { status: "in_progress", at: at("2026-11-10") },
      { status: "todo", at: at("2026-11-01") },
      { status: "done", at: at("2026-11-24") },
    ]);
    expect(statusAt(at("2026-10-30"))).toBeUndefined();
    expect(statusAt(at("2026-11-05"))).toBe("todo");
    expect(statusAt(at("2026-11-20"))).toBe("in_progress");
    expect(statusAt(NOW)).toBe("done");
  });
});

describe("buildTrend", () => {
  const started = timeline([
    { status: "todo", at: at("2026-11-02") },
    { status: "in_progress", at: at("2026-11-10") },
    { status: "done", at: at("2026-11-24") },
  ]);
  const doneLastWeek = timeline([
    { status: "todo", at: at("2026-11-02") },
    { status: "done", at: at("2026-11-18") },
  ]);
  const late = timeline([{ status: "todo", at: at("2026-11-02") }]);

  const figures = buildTrend(
    [
      { statusAt: started, dueDate: null },
      { statusAt: doneLastWeek, dueDate: null },
      { statusAt: late, dueDate: "2026-11-12" },
    ],
    NOW,
    TODAY,
  );

  it("counts open and in-progress tasks at each week's end, now last", () => {
    expect(figures.trend.open).toEqual([0, 0, 0, 0, 3, 3, 2, 1]);
    expect(figures.trend.inProgress).toEqual([0, 0, 0, 0, 0, 1, 1, 0]);
  });

  it("counts what was finished during each week", () => {
    expect(figures.trend.done).toEqual([0, 0, 0, 0, 0, 0, 1, 1]);
    expect(figures.doneThisWeek).toBe(1);
    expect(figures.doneLastWeek).toBe(1);
  });

  it("counts a task overdue once its due day is behind the week's end", () => {
    expect(figures.trend.overdue).toEqual([0, 0, 0, 0, 0, 1, 1, 1]);
  });
});

describe("the team's timeline of a phase", () => {
  const phase: TeamPhaseRow = {
    phaseId: "p",
    projectId: "x",
    projectTitle: "Launch",
    clientName: "Northwind",
    title: "Design",
    dueDate: null,
    isComplete: false,
    createdAt: at("2026-11-01"),
  };
  const history = [
    { phaseId: "p", userId: "a", status: "todo" as const, at: at("2026-11-02") },
    { phaseId: "p", userId: "b", status: "todo" as const, at: at("2026-11-02") },
    { phaseId: "p", userId: "a", status: "done" as const, at: at("2026-11-12") },
    { phaseId: "p", userId: "b", status: "done" as const, at: at("2026-11-24") },
  ];

  it("applies the team rule to the people's statuses at the time", () => {
    const statusAt = teamTimelines([phase], history, undefined).get("p")!;
    expect(statusAt(at("2026-10-30"))).toBeUndefined();
    expect(statusAt(at("2026-11-01"))).toBe("todo");
    expect(statusAt(at("2026-11-15"))).toBe("in_progress");
    expect(statusAt(NOW)).toBe("done");
  });

  it("follows one person's own status when narrowed to them", () => {
    const statusAt = teamTimelines([phase], history, "b").get("p")!;
    expect(statusAt(at("2026-11-15"))).toBe("todo");
  });
});
