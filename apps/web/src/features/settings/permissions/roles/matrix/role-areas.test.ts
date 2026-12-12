import type { RolePermissions } from "@cpsdesk/contracts";
import { describe, expect, it } from "vitest";
import { groupByArea } from "../../permission-groups";
import { hasUnsaved, heldIn, matchingGroups } from "./role-areas";

const cell = (allowed: boolean) => ({ allowed, changed: false });
const saved = {
  rows: [
    {
      permission: "pages.projects",
      admin: cell(true),
      super_admin: cell(true),
      account_manager: cell(true),
    },
    {
      permission: "projects.create",
      admin: cell(false),
      super_admin: cell(true),
      account_manager: cell(true),
    },
    {
      permission: "clients.edit",
      admin: cell(false),
      super_admin: cell(false),
      account_manager: cell(true),
    },
  ],
} as unknown as RolePermissions;
const groups = groupByArea(saved.rows, { withDirector: false });
const labels: Record<string, string> = {
  "pages.projects": "Open Projects",
  "projects.create": "Create projects",
  "clients.edit": "Edit client details",
};
const labelOf = (permission: string) => labels[permission]!;

describe("matchingGroups", () => {
  it("keeps every area while the search is empty", () => {
    expect(matchingGroups(groups, "  ", labelOf)).toEqual(groups);
  });

  it("keeps matching permissions in any case and drops areas left empty", () => {
    const found = matchingGroups(groups, "CREATE", labelOf);
    expect(found.map((group) => group.area)).toEqual(["projects"]);
    expect(found[0]!.rows.map((row) => row.permission)).toEqual(["projects.create"]);
  });
});

describe("heldIn and hasUnsaved", () => {
  const projects = groups.find((group) => group.area === "projects")!.rows;

  it("counts what the role holds, unsaved switches included", () => {
    expect(heldIn(saved, {}, "admin", projects)).toBe(1);
    expect(heldIn(saved, { "admin|projects.create": true }, "admin", projects)).toBe(2);
  });

  it("notices an unsaved switch only in its own area", () => {
    expect(hasUnsaved({ "admin|projects.create": true }, projects)).toBe(true);
    expect(hasUnsaved({ "admin|clients.edit": true }, projects)).toBe(false);
  });
});
