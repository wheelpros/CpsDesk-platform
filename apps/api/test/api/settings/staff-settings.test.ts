import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { projectFixtures } from "../support/project-fixtures";
import { caller, signInAs } from "../support/people";
import { hostOf, originOf, signIn, startTestApp, type TestApp } from "../support/test-app";
import { demoStaffIds } from "./settings-calls";

let testApp: TestApp;
let call: ReturnType<typeof caller>;
let director: string;
const ids: Record<string, string> = {};

interface Listed {
  id: string;
  name: string;
  email: string;
  role: string;
  status: string;
  version: number;
  can: Record<string, boolean>;
}

const staff = async (query = "") =>
  (await call(director, "GET", `/api/settings/staff${query}`)).json() as {
    items: Listed[];
    total: number;
  };

beforeAll(async () => {
  testApp = await startTestApp();
  call = caller(testApp.app);
  director = await signIn(testApp.app, "acme");
  Object.assign(ids, await demoStaffIds(call, director));
}, 120_000);

afterAll(async () => {
  await testApp?.close();
});

const newDepartment = async (name: string) =>
  (await call(director, "POST", "/api/settings/departments", { name })).json().id as string;

describe("Settings > Departments", () => {
  it("creates, renames, archives and restores, refusing a name already in use", async () => {
    const id = await newDepartment("Design");
    expect(
      (await call(director, "POST", "/api/settings/departments", { name: "design" })).statusCode,
    ).toBe(409);
    const renamed = await call(director, "PUT", `/api/settings/departments/${id}`, {
      name: "Brand design",
    });
    expect(renamed.json()).toEqual({ id, name: "Brand design", archived: false, people: 0 });
    const archived = await call(director, "PUT", `/api/settings/departments/${id}/archived`, {
      archived: true,
    });
    expect(archived.json().archived).toBe(true);
    const options = (await call(director, "GET", "/api/settings/staff/options")).json();
    expect(options.departments.map((d: { id: string }) => d.id)).not.toContain(id);
    await call(director, "PUT", `/api/settings/departments/${id}/archived`, { archived: false });
  });
});

describe("Settings > Staff", () => {
  it("lists the Director first, with what the viewer may do to each person", async () => {
    const { items } = await staff();
    expect(items[0]).toMatchObject({ role: "director", can: { edit: false, role: false } });
    expect(items.find((p) => p.role === "admin")!.can).toEqual({
      edit: true,
      role: true,
      manager: true,
      active: true,
      permissions: true,
      resetTwoStep: false,
    });
  });

  it("invites someone who sets a password from the email, then counts as active", async () => {
    const departmentId = await newDepartment("Development");
    const res = await call(director, "POST", "/api/settings/staff", {
      name: "Nadia Haddad",
      email: "Nadia@Acme.Test",
      role: "super_admin",
      departmentId,
      reportsToId: ids.account_manager,
    });
    expect(res.statusCode).toBe(201);
    const invited = (await staff("?search=nadia")).items[0]!;
    expect(invited).toMatchObject({ email: "nadia@acme.test", status: "invited" });

    await testApp.mailSettled();
    const token = /#token=([\w-]{43})/.exec(testApp.mail.lastTo("nadia@acme.test")!.text)![1];
    await testApp.app.inject({
      method: "POST",
      url: "/api/invitations/accept",
      headers: { host: hostOf("acme"), origin: originOf("acme") },
      payload: { token, name: "Nadia Haddad", password: "nadia-passphrase-12" },
    });
    expect((await staff("?status=active&search=nadia")).total).toBe(1);
  });

  it("refuses an email that already has an account", async () => {
    const res = await call(director, "POST", "/api/settings/staff", {
      name: "Copy",
      email: "client@acme.test",
      role: "admin",
      departmentId: null,
      reportsToId: null,
    });
    expect(res.json().error.code).toBe("email_taken");
  });

  it("changes a role, department and manager, never into a reporting loop", async () => {
    const versionOf = async (id: string) =>
      (await staff()).items.find((person) => person.id === id)!.version;
    const edit = async (id: string, change: object) =>
      call(director, "PUT", `/api/settings/staff/${id}`, {
        version: await versionOf(id),
        name: "Lina Admin",
        role: "admin",
        departmentId: null,
        reportsToId: null,
        ...change,
      });
    const moved = await edit(ids.admin!, { role: "super_admin", reportsToId: ids.super_admin });
    expect(moved.json()).toMatchObject({
      role: "super_admin",
      reportsTo: { id: ids.super_admin },
    });

    const superAdmin = { name: "Omar Super Admin", role: "super_admin" };
    const loop = await edit(ids.super_admin!, { ...superAdmin, reportsToId: ids.admin });
    expect(loop.json().error.code).toBe("reports_to_loop");
    expect((await edit(ids.admin!, { reportsToId: ids.admin })).statusCode).toBe(400);
  });

  it("deactivates someone, ending their session, and brings them back", async () => {
    const admin = await signInAs(testApp.app, "admin");
    expect((await call(admin, "GET", "/api/auth/me")).json().id).toBe(ids.admin);
    const off = await call(director, "PUT", `/api/settings/staff/${ids.admin}/active`, {
      active: false,
    });
    expect(off.json().status).toBe("deactivated");
    expect((await call(admin, "GET", "/api/auth/me")).statusCode).toBe(401);
    const on = await call(director, "PUT", `/api/settings/staff/${ids.admin}/active`, {
      active: true,
    });
    expect(on.json().status).toBe("active");
  });

  it("protects the Director from deactivation", async () => {
    const director_ = ids.director!;
    const refused = await call(director, "PUT", `/api/settings/staff/${director_}/active`, {
      active: false,
    });
    expect(refused.json().error.code).toBe("director.active");
  });

  it("rejects new staff management grants and ignores existing ones on every request", async () => {
    const id = ids.super_admin!;
    const manager = await signInAs(testApp.app, "super_admin");
    const url = `/api/settings/permissions/people/${id}`;
    const grant = await call(director, "PUT", url, {
      changes: [{ permission: "staff.manage", allowed: true }],
    });
    expect(grant.statusCode).toBe(403);
    const fixture = await projectFixtures(testApp);
    try {
      await fixture.grant(id, "staff.manage");
      const me = (await call(manager, "GET", "/api/auth/me")).json();
      expect(me.permissions).not.toContain("staff.manage");
      expect((await call(manager, "GET", "/api/settings/staff")).statusCode).toBe(403);
      expect((await call(manager, "GET", "/api/settings/staff/options")).statusCode).toBe(403);
      const invitation = `/api/settings/staff/${ids.admin}/invitation`;
      expect((await call(manager, "POST", invitation, {})).statusCode).toBe(403);
      const off = await call(manager, "PUT", `/api/settings/staff/${ids.admin}/active`, {
        active: false,
      });
      expect(off.statusCode).toBe(403);
      expect((await call(director, "GET", url)).json().rows).not.toContainEqual(
        expect.objectContaining({ permission: "staff.manage" }),
      );
    } finally {
      await fixture.close();
    }
  });

  it("is closed to staff without staff.manage", async () => {
    const admin = await signInAs(testApp.app, "account_manager");
    expect((await call(admin, "GET", "/api/settings/staff")).statusCode).toBe(403);
  });
});
