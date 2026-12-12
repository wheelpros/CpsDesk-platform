import type { RolePermissions } from "@cpsdesk/contracts";
import { describe, expect, it } from "vitest";
import { cellValue, riskyGrants, roleChanges, withSwitch } from "./role-draft";

const cell = (allowed: boolean, changed = false) => ({ allowed, changed });
const saved: RolePermissions = {
  rows: [
    {
      permission: "forms.review",
      admin: cell(false),
      super_admin: cell(true, true),
      account_manager: cell(true),
    },
  ],
};

describe("the role switches", () => {
  it("read the draft first, then what was saved", () => {
    const draft = withSwitch(
      saved,
      {},
      { role: "admin", permission: "forms.review", allowed: true },
    );
    expect(cellValue(saved, draft, "admin", "forms.review")).toBe(true);
    expect(cellValue(saved, draft, "account_manager", "forms.review")).toBe(true);
  });

  it("drop a switch put back where it was saved", () => {
    const on = withSwitch(saved, {}, { role: "admin", permission: "forms.review", allowed: true });
    expect(
      withSwitch(saved, on, { role: "admin", permission: "forms.review", allowed: false }),
    ).toEqual({});
  });

  it("send a value matching the catalog default as null", () => {
    const draft = { "super_admin|forms.review": false, "admin|forms.review": true };
    expect(roleChanges(draft)).toEqual([
      { role: "super_admin", permission: "forms.review", allowed: null },
      { role: "admin", permission: "forms.review", allowed: true },
    ]);
  });

  it("pick out the grants that widen access", () => {
    const changes = [
      { permission: "forms.review", allowed: true },
      { permission: "pages.dashboard", allowed: true },
      { permission: "clients.delete", allowed: false },
    ];
    expect(riskyGrants(changes)).toEqual([{ permission: "forms.review", allowed: true }]);
  });
});
