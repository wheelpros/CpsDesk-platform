import type { RolePermissions } from "@cpsdesk/contracts";
import { describe, expect, it } from "vitest";
import { groupByArea } from "../../permission-groups";
import { hasUnsaved, heldIn } from "./role-areas";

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
