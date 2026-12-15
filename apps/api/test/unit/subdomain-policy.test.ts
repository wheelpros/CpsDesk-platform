import { describe, expect, it } from "vitest";
import { RESERVED_SUBDOMAINS, subdomainProblem, subdomainSchema } from "@cpsdesk/contracts";

describe("the name of an agency's address", () => {
  it.each(["acme", "agency1", "agency2", "north-star", "3d-studio", "abc", "a".repeat(63)])(
    "accepts %s",
    (label) => expect(subdomainProblem(label)).toBeNull(),
  );

  it.each(RESERVED_SUBDOMAINS)("refuses the reserved name %s", (label) => {
    expect(subdomainProblem(label)).not.toBeNull();
  });

  it.each(["adm1n", "p0rtal", "ad-min", "bi11ing", "cpsdesk", "my-cpsdesk", "cp5desk-help"])(
    "refuses %s, which looks like a platform name",
    (label) => expect(subdomainProblem(label)).toBe("reserved"),
  );

  it.each([
    ["ab", "length"],
    ["a".repeat(64), "length"],
    ["-acme", "characters"],
    ["acme-", "characters"],
    ["ac.me", "characters"],
    ["ac_me", "characters"],
    ["аcme", "characters"],
    ["xn--acme-123", "double_hyphen"],
    ["12345", "digits"],
  ])("refuses %s for its %s", (label, problem) => expect(subdomainProblem(label)).toBe(problem));

  it("tidies case and spaces before checking", () => {
    expect(subdomainSchema.parse("  Acme ")).toBe("acme");
    expect(subdomainSchema.safeParse(" ADMIN ").success).toBe(false);
  });
});
