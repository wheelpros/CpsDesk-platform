import { ACCESS_SCOPES, CLIENT_SCOPES, STAFF_ACCESS } from "@cpsdesk/contracts";
import { describe, expect, it } from "vitest";
import { groupAreas, isChange, isSensitive } from "./area-groups";

describe("groupAreas", () => {
  it("places every staff area in exactly one staff group, and clients in theirs", () => {
    const staff = groupAreas(ACCESS_SCOPES, "staff").flatMap(({ areas }) => areas);
    const clients = groupAreas(ACCESS_SCOPES, "client").flatMap(({ areas }) => areas);
    expect(staff.toSorted()).toEqual([...STAFF_ACCESS].toSorted());
    expect(clients.toSorted()).toEqual([...CLIENT_SCOPES].toSorted());
    expect(groupAreas(ACCESS_SCOPES, "staff").every(({ group }) => !group.startsWith("my"))).toBe(
      true,
    );
  });

  it("lists views before changes and drops groups with nothing to offer", () => {
    const groups = groupAreas(["phases:write", "projects:read", "content:read"], "staff");
    expect(groups).toEqual([
      { group: "clients", areas: ["projects:read", "phases:write"] },
      { group: "content", areas: ["content:read"] },
    ]);
  });

  it("keeps only the areas a search matches", () => {
    const groups = groupAreas(STAFF_ACCESS, "staff", (scope) => scope.startsWith("team_forms"));
    expect(groups).toEqual([
      { group: "teamForms", areas: ["team_forms:read", "team_forms:write"] },
    ]);
  });

  it("marks changes, and the admin and deletion areas as sensitive", () => {
    expect(isChange("staff:write")).toBe(true);
    expect(isChange("clients:read")).toBe(false);
    expect(isSensitive("permissions:write")).toBe(true);
    expect(isSensitive("form_deletion:write")).toBe(true);
    expect(isSensitive("permissions:read")).toBe(false);
  });
});
