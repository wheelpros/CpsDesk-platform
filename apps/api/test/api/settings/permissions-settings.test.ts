import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { caller, signInAs } from "../support/people";
import { signIn, startTestApp, type TestApp } from "../support/test-app";
import { DIRECTOR_KEYS } from "./director-grants";
import { demoStaffIds } from "./settings-calls";

let testApp: TestApp;
let call: ReturnType<typeof caller>;
let director: string;
const ids: Record<string, string> = {};

beforeAll(async () => {
  testApp = await startTestApp();
  call = caller(testApp.app);
  director = await signIn(testApp.app, "acme");
  Object.assign(ids, await demoStaffIds(call, director));
}, 120_000);

afterAll(async () => {
  await testApp?.close();
});

type Row = { permission: string } & Record<string, { allowed: boolean; changed: boolean }>;
const rowOf = (rows: Row[], key: string) => rows.find((row) => row.permission === key)!;

describe("Settings > Roles & permissions, by role", () => {
  it("shows the catalog defaults, then the Director's changes, which apply at once", async () => {
    const before = (await call(director, "GET", "/api/settings/permissions/roles")).json().rows;
    expect(rowOf(before, "announcements.send").admin).toEqual({ allowed: false, changed: false });

    const admin = await signInAs(testApp.app, "admin");
    const send = () => call(admin, "POST", "/api/announcements", {});
    expect((await send()).statusCode).toBe(403);

    const saved = await call(director, "PUT", "/api/settings/permissions/roles", {
      changes: [{ role: "admin", permission: "announcements.send", allowed: true }],
    });
    expect(rowOf(saved.json().rows, "announcements.send").admin).toEqual({
      allowed: true,
      changed: true,
    });
    expect((await send()).statusCode).not.toBe(403);

    const reset = await call(director, "PUT", "/api/settings/permissions/roles", {
      changes: [{ role: "admin", permission: "announcements.send", allowed: null }],
    });
    expect(rowOf(reset.json().rows, "announcements.send").admin).toEqual({
      allowed: false,
      changed: false,
    });
  });

  it("refuses unknown keys and giving a Director-only key to a role", async () => {
    for (const permission of ["nope.never", ...DIRECTOR_KEYS]) {
      const res = await call(director, "PUT", "/api/settings/permissions/roles", {
        changes: [{ role: "admin", permission, allowed: true }],
      });
      expect(res.statusCode, permission).toBe(400);
    }
  });
});

describe("Settings > Roles & permissions, one person", () => {
  it("overrides one person over their role, and resets them to it", async () => {
    const url = `/api/settings/permissions/people/${ids.admin}`;
    const saved = await call(director, "PUT", url, {
      changes: [{ permission: "projects.view_all", allowed: true }],
    });
    const row = saved
      .json()
      .rows.find((r: { permission: string }) => r.permission === "projects.view_all");
    expect(row).toEqual({
      permission: "projects.view_all",
      allowed: true,
      source: "override",
      roleAllows: false,
    });

    const reset = await call(director, "PUT", url, {
      changes: [{ permission: "projects.view_all", allowed: null }],
    });
    const after = reset
      .json()
      .rows.find((r: { permission: string }) => r.permission === "projects.view_all");
    expect(after.source).toBe("default");
  });

  it("names each permission in Tracking, and records nothing when nothing changed", async () => {
    const save = (url: string, change: object) =>
      call(director, "PUT", `/api/settings/permissions/${url}`, { changes: [change] });
    const newest = async () =>
      (await call(director, "GET", "/api/audit-events?page=1")).json().items[0] as {
        id: string;
        action: string;
        changes: unknown[];
      };
    const person = `people/${ids.admin}`;
    await save(person, { permission: "projects.view_all", allowed: true });
    const recorded = await newest();
    expect(recorded.action).toBe("permissions.person_changed");
    expect(recorded.changes).toContainEqual({
      field: "projects.view_all",
      kind: { kind: "permission" },
      before: "inherited",
      after: "allowed",
    });
    await save(person, { permission: "projects.view_all", allowed: true });
    expect((await newest()).id).toBe(recorded.id);
    await save(person, { permission: "projects.view_all", allowed: null });

    await save("roles", { role: "admin", permission: "announcements.send", allowed: true });
    expect((await newest()).changes).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ field: "role", after: "admin" }),
        expect.objectContaining({ field: "announcements.send", after: "allowed" }),
      ]),
    );
    await save("roles", { role: "admin", permission: "announcements.send", allowed: null });
  });

  it("lists staff to choose from, without the Director", async () => {
    const people = await call(director, "GET", "/api/settings/permissions/people");
    expect(people.json()).toContainEqual({ id: ids.admin, name: "Lina Admin", role: "admin" });
    expect(people.json()).not.toContainEqual(expect.objectContaining({ role: "director" }));
  });

  it.each(DIRECTOR_KEYS)("neither offers %s nor lets the Director hand it out", async (key) => {
    const url = `/api/settings/permissions/people/${ids.admin}`;
    const handOut = await call(director, "PUT", url, {
      changes: [{ permission: key, allowed: true }],
    });
    expect(handOut.statusCode).toBe(403);
    expect(handOut.json().error.code).toBe("director_only_permission");
    for (const path of [url, "/api/settings/permissions/roles"]) {
      const { rows } = (await call(director, "GET", path)).json();
      expect(rows).not.toContainEqual(expect.objectContaining({ permission: key }));
    }
  });

  it("answers the same 404 for a client, a stranger and a malformed id", async () => {
    const client = await signIn(testApp.app, "acme", undefined, "client@acme.test");
    const clientId = (await call(client, "GET", "/api/auth/me")).json().id;
    for (const id of [clientId, crypto.randomUUID(), "x"]) {
      const res = await call(director, "GET", `/api/settings/permissions/people/${id}`);
      expect(res.statusCode).toBe(404);
    }
  });
});
