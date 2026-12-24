import { describe, expect, it } from "vitest";
import {
  decide,
  effectivePermissions,
  PERMISSION_KEYS,
  PERMISSIONS,
  STAFF_ROLES,
  type PermissionRows,
  type Principal,
} from "../src";

const DIRECTOR_KEYS = ["staff.manage", "settings.manage", "permissions.manage"] as const;
const NO_ROWS: PermissionRows = { role: {}, person: {} };
const staff = (role: Principal["role"]): Principal => ({ kind: "staff", role });

describe("decide", () => {
  it("gives clients nothing, whatever the rows say", () => {
    const client: Principal = { kind: "client", role: null };
    const rows: PermissionRows = {
      role: { "pages.dashboard": true },
      person: { "pages.dashboard": true },
    };
    expect(decide(client, "pages.dashboard", rows)).toEqual({ allowed: false, source: "system" });
  });

  it("gives staff with no role, or an unknown one, nothing", () => {
    expect(decide(staff(null), "pages.dashboard", NO_ROWS).allowed).toBe(false);
    expect(decide(staff("owner" as never), "pages.dashboard", NO_ROWS).allowed).toBe(false);
  });

  it("gives the Director everything, including Director-only keys", () => {
    for (const permission of PERMISSION_KEYS) {
      expect(decide(staff("director"), permission, NO_ROWS)).toEqual({
        allowed: true,
        source: "director",
      });
    }
  });

  it("falls back to the catalog default per role", () => {
    expect(decide(staff("account_manager"), "clients.edit", NO_ROWS)).toEqual({
      allowed: true,
      source: "default",
    });
    expect(decide(staff("super_admin"), "clients.edit", NO_ROWS)).toEqual({
      allowed: false,
      source: "default",
    });
    expect(decide(staff("admin"), "clients.details", NO_ROWS).allowed).toBe(false);
  });

  it("lets a role row beat the default", () => {
    const rows: PermissionRows = { role: { "clients.edit": true }, person: {} };
    expect(decide(staff("super_admin"), "clients.edit", rows)).toEqual({
      allowed: true,
      source: "role",
    });
  });

  it("lets a person's override beat their role row, both ways", () => {
    const deny: PermissionRows = {
      role: { "clients.edit": true },
      person: { "clients.edit": false },
    };
    expect(decide(staff("account_manager"), "clients.edit", deny)).toEqual({
      allowed: false,
      source: "override",
    });
    const allow: PermissionRows = {
      role: { "clients.edit": false },
      person: { "clients.edit": true },
    };
    expect(decide(staff("account_manager"), "clients.edit", allow).allowed).toBe(true);
  });

  it("never hands out a Director-only key through a role row", () => {
    for (const key of DIRECTOR_KEYS) {
      const rows: PermissionRows = { role: { [key]: true }, person: {} };
      expect(decide(staff("account_manager"), key, rows).allowed, key).toBe(false);
    }
  });

  it.each(STAFF_ROLES)("ignores old one-person grants of the Director's keys for %s", (role) => {
    const person = Object.fromEntries(DIRECTOR_KEYS.map((key) => [key, true]));
    const held = effectivePermissions(staff(role), { role: {}, person });
    for (const key of DIRECTOR_KEYS) expect(held).not.toContain(key);
  });
});

describe("the catalog", () => {
  it("gives no Director-only key to any role by default", () => {
    for (const [key, definition] of Object.entries(PERMISSIONS)) {
      if ("directorOnly" in definition) expect(definition.roles, key).toEqual([]);
    }
  });

  it("keeps the original portal's defaults for each role", () => {
    const held = (role: (typeof STAFF_ROLES)[number]) => effectivePermissions(staff(role), NO_ROWS);
    expect(held("admin")).toEqual([
      "pages.dashboard",
      "pages.forms",
      "pages.content",
      "pages.projects",
      "pages.files",
      "pages.messages",
      "pages.notifications",
      "pages.daily_reports",
    ]);
    expect(held("account_manager")).toContain("content.publish");
    expect(held("super_admin")).not.toContain("content.publish");
    expect(held("account_manager")).toContain("content.edit");
    expect(held("super_admin")).not.toContain("content.edit");
    for (const approval of ["content.ask_approval", "tasks.ask_approval"]) {
      expect(held("super_admin")).toContain(approval);
      expect(held("account_manager")).toContain(approval);
    }
  });
});
