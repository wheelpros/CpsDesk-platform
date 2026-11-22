import { describe, expect, it } from "vitest";
import { initialOf } from "./avatar";

describe("initialOf", () => {
  it("takes the first letter, in capitals where the script has them", () => {
    expect(initialOf("  amy clarke")).toBe("A");
    expect(initialOf("نورة القحطاني")).toBe("ن");
  });

  it("keeps a letter outside the basic plane whole", () => {
    expect(initialOf("𝒜lice")).toBe("𝒜");
  });

  it("falls back to a question mark for an empty name", () => {
    expect(initialOf("   ")).toBe("?");
  });
});
