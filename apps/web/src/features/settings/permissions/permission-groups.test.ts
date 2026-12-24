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
  it("orders rows by area as the catalog does, leaving out unknown keys and the Director's own", () => {
    expect(groupByArea(rows)).toEqual([
      { area: "dashboard", rows: [{ permission: "pages.dashboard" }] },
      { area: "clients", rows: [{ permission: "clients.delete" }] },
    ]);
  });
});

describe("roleDefault", () => {
  it("reads the catalog's starting roles", () => {
    expect(roleDefault("account_manager", "forms.review")).toBe(true);
    expect(roleDefault("admin", "forms.review")).toBe(false);
  });
});
