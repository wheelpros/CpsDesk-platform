import { describe, expect, it } from "vitest";
import {
  changesOf,
  peopleIn,
  withNames,
} from "../../../../src/modules/audit/presenting/audit-changes";

describe("the values Tracking shows", () => {
  it("shows a new record's listed values and nothing else", () => {
    const changes = changesOf("client.invited", null, {
      company: "Acme",
      owner: "o@acme.test",
      signUpRequestId: "hidden",
    });
    expect(changes.map((c) => c.field)).toEqual(["company", "owner"]);
    expect(changes[0]).toEqual({
      field: "company",
      kind: { kind: "text" },
      before: null,
      after: "Acme",
    });
  });

  it("shows only what an edit changed", () => {
    const changes = changesOf(
      "phase.updated",
      { title: "Design", status: "draft", date: "2026-01-01" },
      { title: "Design", status: "published", date: "2026-01-01" },
    );
    expect(changes).toEqual([
      {
        field: "status",
        kind: { kind: "status", of: "publish" },
        before: "draft",
        after: "published",
      },
    ]);
  });

  it("treats a reordered list of people as unchanged only when it is the same list", () => {
    const same = changesOf("project.updated", { memberIds: ["a", "b"] }, { memberIds: ["a", "b"] });
    expect(same).toEqual([]);
  });

  it("shows nothing for an action Tracking doesn't list", () => {
    expect(changesOf("test.unknown", null, { secret: 1 })).toEqual([]);
  });

  it("swaps people's ids for names, and leaves someone removed without one", () => {
    const changes = changesOf(
      "project.updated",
      { managerUserId: "u1", memberIds: ["u1"] },
      { managerUserId: "u2", memberIds: ["u1", "gone"] },
    );
    expect(peopleIn(changes).sort()).toEqual(["gone", "u1", "u2"]);
    const named = withNames(
      changes,
      new Map([
        ["u1", "Sara"],
        ["u2", "Omar"],
      ]),
    );
    expect(named).toEqual([
      { field: "managerUserId", kind: { kind: "person" }, before: "Sara", after: "Omar" },
      { field: "memberIds", kind: { kind: "people" }, before: ["Sara"], after: ["Sara", null] },
    ]);
  });
});
