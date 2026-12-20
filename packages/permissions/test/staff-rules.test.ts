import { describe, expect, it } from "vitest";
import { permissionChangeRefusal, staffActionRefusal, type StaffMember } from "../src";

const director: StaffMember = { id: "d", role: "director", directorPermissions: [] };
const manager: StaffMember = { id: "m", role: "account_manager", directorPermissions: [] };
const delegate: StaffMember = {
  id: "x",
  role: "super_admin",
  directorPermissions: ["permissions.manage"],
};
const admin: StaffMember = { id: "a", role: "admin", directorPermissions: [] };

describe("staffActionRefusal", () => {
  it("protects the Director from everyone, the Director included", () => {
    expect(staffActionRefusal(delegate, director, "remove")).toBe("director.remove");
    expect(staffActionRefusal(director, director, "role")).toBe("director.role");
  });

  it("stops people changing their own access, but lets them edit their details", () => {
    expect(staffActionRefusal(manager, manager, "permissions")).toBe("self.permissions");
    expect(staffActionRefusal(manager, manager, "active")).toBe("self.active");
    expect(staffActionRefusal(manager, manager, "edit")).toBeNull();
  });

  it("lets only the Director touch someone holding a Director-only key", () => {
    expect(staffActionRefusal(manager, delegate, "role")).toBe("holds_director_permission");
    expect(staffActionRefusal(director, delegate, "role")).toBeNull();
  });

  it("allows an ordinary change to an ordinary colleague", () => {
    expect(staffActionRefusal(delegate, admin, "role")).toBeNull();
  });
});

describe("permissionChangeRefusal", () => {
  it("keeps staff management out of individual overrides even for the Director", () => {
    expect(permissionChangeRefusal(director, ["staff.manage"], null)).toBe(
      "director_only_permission",
    );
    expect(permissionChangeRefusal(director, ["permissions.manage"], "account_manager")).toBeNull();
  });

  it("keeps Director-only keys with the Director", () => {
    expect(permissionChangeRefusal(delegate, ["staff.manage"], null)).toBe(
      "director_only_permission",
    );
  });

  it("stops anyone changing their own role's row", () => {
    expect(permissionChangeRefusal(delegate, ["clients.edit"], "super_admin")).toBe("own_role");
    expect(permissionChangeRefusal(delegate, ["clients.edit"], "admin")).toBeNull();
  });
});
