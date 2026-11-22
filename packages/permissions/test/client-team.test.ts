import { describe, expect, it } from "vitest";
import { isTeamRole, teamColumnsFor } from "../src";

describe("teamColumnsFor", () => {
  it("lets each role manage the roles under it", () => {
    expect(teamColumnsFor("director")).toEqual(["account_manager", "super_admin", "admin"]);
    expect(teamColumnsFor("account_manager")).toEqual(["super_admin", "admin"]);
    expect(teamColumnsFor("super_admin")).toEqual(["admin"]);
    expect(teamColumnsFor("admin")).toEqual([]);
  });

  it("gives clients and unknown roles nothing", () => {
    expect(teamColumnsFor(null)).toEqual([]);
    expect(teamColumnsFor("owner" as never)).toEqual([]);
  });
});

describe("isTeamRole", () => {
  it("knows the three columns and nothing else", () => {
    expect(isTeamRole("admin")).toBe(true);
    expect(isTeamRole("director")).toBe(false);
  });
});
