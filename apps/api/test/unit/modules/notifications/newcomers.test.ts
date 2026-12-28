import { describe, expect, it } from "vitest";
import { newcomers } from "../../../../src/modules/notifications/record/newcomers";

describe("who hears they were added", () => {
  it("is everyone on a new record", () => {
    expect(newcomers([], ["a", "b"])).toEqual(["a", "b"]);
  });

  it("is only who wasn't on it before, never who left", () => {
    expect(newcomers(["a", "b"], ["b", "c"])).toEqual(["c"]);
    expect(newcomers(["a", "b"], ["a"])).toEqual([]);
  });
});
