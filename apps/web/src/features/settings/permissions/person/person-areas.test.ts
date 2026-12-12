import type { PersonPermissions } from "@cpsdesk/contracts";
import { describe, expect, it } from "vitest";
import { personHasUnsaved, personHeldIn } from "./person-areas";

const rows = [
  { permission: "pages.projects", roleAllows: true, allowed: true, source: "role" },
  { permission: "projects.create", roleAllows: false, allowed: false, source: "role" },
  { permission: "projects.view_all", roleAllows: false, allowed: true, source: "override" },
] as unknown as PersonPermissions["rows"];

describe("personHeldIn", () => {
  it("counts their role's permissions and their own exceptions", () => {
    expect(personHeldIn({}, rows)).toBe(2);
  });

  it("counts unsaved choices", () => {
    expect(personHeldIn({ "projects.create": "allow", "pages.projects": "deny" }, rows)).toBe(2);
    expect(personHeldIn({ "projects.view_all": "role" }, rows)).toBe(1);
  });
});

describe("personHasUnsaved", () => {
  it("notices an unsaved choice only in its own area", () => {
    expect(personHasUnsaved({ "projects.create": "allow" }, rows)).toBe(true);
    expect(personHasUnsaved({ "clients.edit": "allow" }, rows)).toBe(false);
  });
});
