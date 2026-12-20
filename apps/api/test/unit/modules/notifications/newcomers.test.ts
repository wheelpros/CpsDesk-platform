import { describe, expect, it } from "vitest";
import { newcomers, teamAccess } from "../../../../src/modules/notifications/record/newcomers";

const draft = { createdBy: "author", status: "draft" } as const;
const published = { createdBy: "author", status: "published" } as const;

describe("who hears they were added", () => {
  it("is everyone on a record made public at once", () => {
    expect(newcomers(null, teamAccess(published, ["a", "b"]))).toEqual(["a", "b"]);
  });

  it("is only who joined a published record", () => {
    const before = teamAccess(published, ["a", "b"]);
    expect(newcomers(before, teamAccess(published, ["b", "c"]))).toEqual(["c"]);
  });

  it("is nobody while it is a draft, then the whole team when it is published", () => {
    const before = teamAccess(draft, ["a"]);
    expect(newcomers(before, teamAccess(draft, ["a", "b"]))).toEqual([]);
    expect(newcomers(before, teamAccess(published, ["a", "b"]))).toEqual(["a", "b"]);
  });

  it("tells an author put on their own draft at once, and not again", () => {
    const joined = teamAccess(draft, ["author"]);
    expect(newcomers(teamAccess(draft, []), joined)).toEqual(["author"]);
    expect(newcomers(joined, teamAccess(published, ["author"]))).toEqual([]);
  });
});
