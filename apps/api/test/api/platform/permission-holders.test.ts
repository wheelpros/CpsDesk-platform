import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eq, rolePermissions, users, withTenant } from "@cpsdesk/db";
import { PERMISSION_KEYS } from "@cpsdesk/permissions";
import { PermissionService } from "../../../src/core/permissions/permission.service";
import { PermissionsRepository } from "../../../src/core/permissions/permissions.repository";
import { projectFixtures, type ProjectFixtures } from "../support/project-fixtures";
import { startTestApp, type TestApp } from "../support/test-app";

let testApp: TestApp;
let f: ProjectFixtures;

beforeAll(async () => {
  testApp = await startTestApp();
  f = await projectFixtures(testApp);
}, 120_000);

afterAll(async () => {
  await f?.close();
  await testApp?.close();
});

describe("who holds a permission", () => {
  it("answers for a whole team as it does for each person, roles and overrides alike", async () => {
    const denied = await f.staff("account_manager", "Denied");
    const allowed = await f.staff("admin", "Allowed");
    await f.grant(denied.id, "projects.be_manager", false);
    await f.grant(allowed.id, "projects.be_manager", true);
    await withTenant(f.owner.db, f.acmeId, (tx) =>
      tx
        .insert(rolePermissions)
        .values({
          agencyId: f.acmeId,
          role: "super_admin",
          permission: "pages.files",
          allowed: false,
        })
        .onConflictDoNothing(),
    );
    const staff = await withTenant(f.owner.db, f.acmeId, (tx) =>
      tx.select().from(users).where(eq(users.kind, "staff")),
    );
    const permissions = new PermissionService(new PermissionsRepository(f.owner.db));
    for (const permission of PERMISSION_KEYS) {
      const holders = await permissions.holders(f.acmeId, staff, permission);
      const oneByOne = [];
      for (const person of staff) {
        if (await permissions.can(f.acmeId, person, permission)) oneByOne.push(person.id);
      }
      expect(holders.map((person) => person.id)).toEqual(oneByOne);
    }
    const managers = await permissions.holders(f.acmeId, staff, "projects.be_manager");
    const ids = managers.map((person) => person.id);
    expect(ids).toContain(allowed.id);
    expect(ids).not.toContain(denied.id);
  });
});
