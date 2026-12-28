import { describe, expect, it } from "vitest";
import { teamStatus } from "../../../../src/modules/dashboard/team-work/team-status";
import { presentTeamWork } from "../../../../src/modules/dashboard/team-work/team-work-view";
import type {
  TeamAssignmentRow,
  TeamPhaseRow,
} from "../../../../src/modules/dashboard/team-work/team-work.repository";

describe("the team's status of a phase", () => {
  it("is New with nobody on it, unless the phase is complete", () => {
    expect(teamStatus([], false)).toBe("todo");
    expect(teamStatus([], true)).toBe("done");
  });

  it("is done only when everyone is done", () => {
    expect(teamStatus(["done", "done"], false)).toBe("done");
    expect(teamStatus(["done", "todo"], false)).toBe("in_progress");
  });

  it("is in progress once anyone has started", () => {
    expect(teamStatus(["todo", "in_progress"], false)).toBe("in_progress");
    expect(teamStatus(["todo", "todo"], false)).toBe("todo");
  });

  it("is always done for a complete phase", () => {
    expect(teamStatus(["todo"], true)).toBe("done");
  });
});

const phase = (title: string, dueDate: string | null = null, isComplete = false): TeamPhaseRow => ({
  phaseId: title,
  projectId: "p1",
  projectTitle: "Launch",
  clientName: "Northwind",
  title,
  dueDate,
  isComplete,
  createdAt: new Date("2026-01-01T00:00:00Z"),
});

const on = (
  phaseId: string,
  userId: string,
  status: TeamAssignmentRow["status"],
  missing: TeamAssignmentRow["missing"] = [],
) =>
  ({
    phaseId,
    userId,
    name: userId === "u1" ? "Amal" : "Badr",
    role: "admin",
    photoSha256: null,
    status,
    missing,
  }) satisfies TeamAssignmentRow;

const TODAY = "2026-11-23";
const NOW = new Date("2026-11-23T12:00:00Z");

describe("team work", () => {
  const snapshot = {
    phases: [phase("Design", "2026-11-01"), phase("Copy", "2026-12-01"), phase("Nobody's")],
    assignments: [
      on("Design", "u1", "done", ["cover"]),
      on("Design", "u2", "todo", ["description", "cover"]),
      on("Copy", "u2", "todo"),
    ],
    posts: [],
    postParts: [],
    leads: [],
    reports: [],
    projects: 2,
    history: [],
  };

  it("works out each phase's status and overdue flag", () => {
    const work = presentTeamWork(snapshot, undefined, NOW, TODAY);
    expect(work.items.map((i) => [i.title, i.status, i.overdue])).toEqual([
      ["Copy", "todo", false],
      ["Nobody's", "todo", false],
      ["Design", "in_progress", true],
    ]);
    expect(work.counts).toEqual({ todo: 2, in_progress: 1, done: 0, overdue: 1 });
    expect(work.projects).toBe(2);
  });

  it("says what each phase still waits for: from everyone, or from the one person picked", () => {
    const missing = (person?: string) =>
      presentTeamWork(snapshot, person, NOW, TODAY).items.map((item) => [
        item.title,
        "missing" in item && item.missing,
      ]);
    expect(missing()).toContainEqual(["Design", ["description", "cover"]]);
    expect(missing("u1")).toEqual([["Design", ["cover"]]]);
  });

  it("lists everyone who is on a phase", () => {
    const work = presentTeamWork(snapshot, undefined, NOW, TODAY);
    expect(work.people.map((p) => p.name)).toEqual(["Amal", "Badr"]);
  });

  it("narrows to one person's phases, each at that person's own status", () => {
    const work = presentTeamWork(snapshot, "u1", NOW, TODAY);
    expect(work.items.map((i) => [i.title, i.status, i.overdue])).toEqual([
      ["Design", "done", false],
    ]);
    expect(work.counts).toEqual({ todo: 0, in_progress: 0, done: 1, overdue: 0 });
    expect(work.people).toHaveLength(2);
  });
});

describe("team work across kinds", () => {
  const person = (userId: string) => ({ userId, name: userId, role: "admin", photoSha256: null });
  const snapshot = {
    phases: [phase("Design", "2026-12-01")],
    assignments: [on("Design", "u1", "todo")],
    posts: [{ postId: "post", title: "Reel", clientName: null, dueDate: "2026-11-01" }],
    postParts: [
      { postId: "post", ...person("u1"), status: "done" as const, missing: [] },
      { postId: "post", ...person("u3"), status: "todo" as const, missing: ["link" as const] },
    ],
    leads: [
      {
        leadId: "lead",
        title: "Sam Lee",
        inquiryId: "i",
        inquiryTitle: "Brief",
        owner: person("u4"),
      },
    ],
    reports: [],
    projects: 1,
    history: [],
  };

  it("adds posts and new leads, each with its type and people", () => {
    const work = presentTeamWork(snapshot, undefined, NOW, TODAY);
    expect(work.items.map((i) => [i.type, i.title, i.status, i.overdue])).toEqual([
      ["phase", "Design", "todo", false],
      ["inquiry", "Sam Lee", "todo", false],
      ["content", "Reel", "in_progress", true],
    ]);
    expect(work.items.at(-1)).toMatchObject({ missing: ["link"] });
    expect(work.people.map((p) => p.userId)).toEqual(["u1", "u3", "u4"]);
  });

  it("narrows posts and leads to one person", () => {
    const work = presentTeamWork(snapshot, "u1", NOW, TODAY);
    expect(work.items.map((i) => [i.type, i.status])).toEqual([
      ["phase", "todo"],
      ["content", "done"],
    ]);
    expect(presentTeamWork(snapshot, "u4", NOW, TODAY).items.map((i) => i.type)).toEqual([
      "inquiry",
    ]);
  });
});
