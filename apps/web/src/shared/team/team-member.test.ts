import { describe, expect, it } from "vitest";
import { newMember, teamBodyOf, teamMembersOf } from "./team-member";

describe("teamBodyOf", () => {
  it("sends a status only where the editor changed it, and for anyone new", () => {
    const members = [
      { ...newMember("u1"), status: "done" as const },
      { ...newMember("u2"), status: "in_progress" as const, requireEstimate: true },
      { ...newMember("u3"), assignmentNote: "Draw it" },
    ];
    const saved = [
      { id: "u1", status: "done" as const },
      { id: "u2", status: "todo" as const },
    ];
    expect(teamBodyOf(members, saved)).toEqual([
      { userId: "u1", assignmentNote: "", requireEstimate: false },
      { userId: "u2", assignmentNote: "", requireEstimate: true, status: "in_progress" },
      { userId: "u3", assignmentNote: "Draw it", requireEstimate: false, status: "todo" },
    ]);
  });
});

describe("teamMembersOf", () => {
  it("shows a person without a note as an empty one", () => {
    const saved = {
      id: "u1",
      status: "done",
      assignmentNote: null,
      requireEstimate: true,
    } as const;
    expect(teamMembersOf([saved])).toEqual([
      { userId: "u1", status: "done", assignmentNote: "", requireEstimate: true },
    ]);
  });
});
