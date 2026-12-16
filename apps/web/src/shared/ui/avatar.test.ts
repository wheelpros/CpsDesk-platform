import { describe, expect, it } from "vitest";
import { initialOf } from "./avatar";

describe("initialOf", () => {
  it.each([
    ["sara account manager", "S"],
    ["  amy clarke", "A"],
    ["نورة القحطاني", "ن"],
    ["  مدير بيتا", "م"],
    ["𝒜lex", "𝒜"],
    ["𝒜lice", "𝒜"],
    ["", "?"],
    [" ", "?"],
    ["   ", "?"],
  ])("shows the avatar initial for %j", (name, expected) => {
    expect(initialOf(name)).toBe(expected);
  });
});
