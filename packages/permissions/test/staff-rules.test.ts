import { describe, expect, it } from "vitest";
import { permissionChangeRefusal, staffActionRefusal, type StaffMember } from "../src";

const director: StaffMember = { id: "d", role: "director" };
const manager: StaffMember = { id: "m", role: "account_manager" };
const superAdmin: StaffMember = { id: "x", role: "super_admin" };
const admin: StaffMember = { id: "a", role: "admin" };

describe("staffActionRefusal", () => {
  it("protects the Director from everyone, the Director included", () => {
    expect(staffActionRefusal(superAdmin, director, "remove")).toBe("director.remove");
    expect(staffActionRefusal(director, director, "role")).toBe("director.role");
  });

  it("stops people changing their own access, but lets them edit their details", () => {
    expect(staffActionRefusal(manager, manager, "permissions")).toBe("self.permissions");
    expect(staffActionRefusal(manager, manager, "active")).toBe("self.active");
    expect(staffActionRefusal(manager, manager, "edit")).toBeNull();
  });

  it("allows an ordinary change to an ordinary colleague", () => {
    expect(staffActionRefusal(superAdmin, admin, "role")).toBeNull();
  });
});

describe("permissionChangeRefusal", () => {
  it.each(["staff.manage", "settings.manage", "permissions.manage"] as const)(
    "lets nobody hand out %s, the Director included",
    (key) => {
      expect(permissionChangeRefusal(director, [key], null)).toBe("director_only_permission");
      expect(permissionChangeRefusal(superAdmin, [key], "admin")).toBe("director_only_permission");
    },
  );

  it("stops anyone changing their own role's row", () => {
    expect(permissionChangeRefusal(superAdmin, ["clients.edit"], "super_admin")).toBe("own_role");
    expect(permissionChangeRefusal(superAdmin, ["clients.edit"], "admin")).toBeNull();
  });
});
