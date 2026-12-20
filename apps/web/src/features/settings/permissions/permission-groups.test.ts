import { describe, expect, it } from "vitest";
import { groupByArea, roleDefault } from "./permission-groups";

const rows = [
  { permission: "settings.manage" },
  { permission: "clients.delete" },
  { permission: "pages.dashboard" },
  { permission: "made.up" },
  { permission: "staff.manage" },
];

describe("groupByArea", () => {
  it("orders rows by area as the catalog does, leaving out unknown keys", () => {
    expect(groupByArea(rows, { withDirector: true })).toEqual([
      { area: "dashboard", rows: [{ permission: "pages.dashboard" }] },
      { area: "clients", rows: [{ permission: "clients.delete" }] },
      { area: "director", rows: [{ permission: "settings.manage" }] },
    ]);
  });

  it("leaves out the Director's own powers where a role can't hold them", () => {
    const areas = groupByArea(rows, { withDirector: false }).map((group) => group.area);
    expect(areas).toEqual(["dashboard", "clients"]);
  });
});

describe("roleDefault", () => {
  it("reads the catalog's starting roles", () => {
    expect(roleDefault("account_manager", "forms.review")).toBe(true);
    expect(roleDefault("admin", "forms.review")).toBe(false);
  });
});
