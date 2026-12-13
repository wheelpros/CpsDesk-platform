import { describe, expect, it } from "vitest";
import { allowedWith, choiceOf, personChanges, withChoice } from "./person-draft";

const row = (source: "override" | "role" | "default", allowed: boolean, roleAllows = false) => ({
  permission: "clients.delete",
  source,
  allowed,
  roleAllows,
});

describe("one person's choices", () => {
  it("start from what was saved: an override, or the role", () => {
    expect(choiceOf(row("override", true), {})).toBe("allow");
    expect(choiceOf(row("override", false), {})).toBe("deny");
    expect(choiceOf(row("role", true, true), {})).toBe("role");
  });

  it("follow the role's answer while they follow the role", () => {
    expect(allowedWith(row("default", false, true), "role")).toBe(true);
    expect(allowedWith(row("default", false, true), "deny")).toBe(false);
  });

  it("drop a choice put back, and send role as null", () => {
    const saved = row("override", true);
    const draft = withChoice(saved, {}, "role");
    expect(personChanges(draft)).toEqual([{ permission: "clients.delete", allowed: null }]);
    expect(withChoice(saved, draft, "allow")).toEqual({});
  });
});
