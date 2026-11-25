import { describe, expect, it } from "vitest";
import { emptyAudience, isComplete, toTeam } from "./audience-draft";

describe("audience draft", () => {
  it("starts private", () => {
    expect(toTeam(emptyAudience())).toEqual({ access: "none", userIds: [] });
  });

  it("needs someone for chosen people", () => {
    expect(isComplete({ ...emptyAudience(), access: "people" })).toBe(false);
    expect(isComplete({ ...emptyAudience(), access: "people", userIds: ["a"] })).toBe(true);
    expect(isComplete({ ...emptyAudience(), access: "everyone" })).toBe(true);
  });

  it("sends people only for chosen people", () => {
    const draft = { ...emptyAudience(), userIds: ["a"] };
    expect(toTeam({ ...draft, access: "everyone" })).toEqual({ access: "everyone", userIds: [] });
    expect(toTeam({ ...draft, access: "people" })).toEqual({ access: "people", userIds: ["a"] });
  });
});
