import { describe, expect, it } from "vitest";
import { givenInputs, newMember, teamBodyOf, teamMembersOf } from "./team-member";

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
    expect(teamBodyOf(members, { saved, ownId: "me" })).toEqual([
      { userId: "u1", assignmentNote: "", requireEstimate: false, inputs: [] },
      {
        userId: "u2",
        assignmentNote: "",
        requireEstimate: true,
        inputs: [],
        status: "in_progress",
      },
      {
        userId: "u3",
        assignmentNote: "Draw it",
        requireEstimate: false,
        inputs: [],
        status: "todo",
      },
    ]);
  });

  it("leaves out the editor's own status, which goes with their part", () => {
    const [me] = teamBodyOf([{ ...newMember("me"), status: "done" }], { ownId: "me" });
    expect(me).not.toHaveProperty("status");
  });
});

describe("teamMembersOf", () => {
  it("shows a person without a note as an empty one", () => {
    const saved = {
      id: "u1",
      status: "done" as const,
      assignmentNote: null,
      requireEstimate: true,
      inputs: ["link"],
    } satisfies Parameters<typeof teamMembersOf>[0][number];
    expect(teamMembersOf([saved])).toEqual([
      {
        userId: "u1",
        status: "done",
        assignmentNote: "",
        requireEstimate: true,
        inputs: ["link"],
      },
    ]);
  });
});

describe("givenInputs", () => {
  const state = { caption: true, link: false };
  const done = { status: "done" as const, inputs: [] };

  it("puts a finished person back to work only when a new input is empty", () => {
    expect(givenInputs(done, ["link"], state)).toEqual({
      inputs: ["link"],
      status: "in_progress",
    });
    expect(givenInputs(done, ["caption"], state)).toEqual({ inputs: ["caption"] });
    expect(givenInputs({ ...done, inputs: ["link"] }, [], state)).toEqual({ inputs: [] });
  });

  it("leaves everyone else's progress alone", () => {
    expect(givenInputs({ ...done, status: "todo" }, ["link"], state)).toEqual({
      inputs: ["link"],
    });
  });
});
