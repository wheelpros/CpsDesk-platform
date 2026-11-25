import { describe, expect, it } from "vitest";
import { toggleChoice } from "./choice-tiles";

const several = { single: false, options: ["a", "b", "c"] };

describe("toggleChoice", () => {
  it("keeps several choices in the form's order, and takes one off again", () => {
    expect(toggleChoice(several, ["c"], "a")).toEqual(["a", "c"]);
    expect(toggleChoice(several, ["a", "c"], "c")).toEqual(["a"]);
  });

  it("replaces the choice when only one is asked", () => {
    expect(toggleChoice({ ...several, single: true }, ["a"], "b")).toEqual(["b"]);
  });
});
