import { describe, expect, it } from "vitest";
import { initialOf } from "@/shared/ui/avatar";

describe("initialOf", () => {
  it("takes the first letter, capitalised", () => {
    expect(initialOf("sara account manager")).toBe("S");
  });

  it("works for Arabic names and leading spaces", () => {
    expect(initialOf("  مدير بيتا")).toBe("م");
  });

  it("keeps a letter outside the basic plane whole", () => {
    expect(initialOf("𝒜lex")).toBe("𝒜");
  });

  it("falls back for an empty name", () => {
    expect(initialOf(" ")).toBe("?");
  });
});
