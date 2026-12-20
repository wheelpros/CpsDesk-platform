import { randomUUID } from "node:crypto";
import { expect, it, beforeAll } from "vitest";
import { ADMIN_SCOPES } from "@cpsdesk/contracts";
import { staffConnection } from "../support/mcp/staff-reads";
import { confirm, prepare, type Send } from "../support/mcp/changes";
import { mcpFixture } from "../support/mcp/fixture";
import { caller, signInAs } from "../support/people";
import { allowApps, everyApp } from "../support/mcp/policy";

const fixture = mcpFixture(false, true, true, true, true, true, true);
let send: Send;
let admin: string;
let delegate: string;
const staff = { name: "New colleague", role: "admin", departmentId: null, reportsToId: null };
const invite = { ...staff, email: "person@example.test" };
const choice = { permission: "team.overview", allowed: true };
const changes = [choice];

beforeAll(async () => {
  const { portal } = fixture();
  const call = caller(portal.app, "demo");
  const idOf = async (role: "admin" | "super_admin") =>
    (await call(await signInAs(portal.app, role, "demo"), "GET", "/api/auth/me")).json().id;
  admin = await idOf("admin");
  delegate = await idOf("super_admin");
  send = await staffConnection(fixture, [...ADMIN_SCOPES]);
});

async function refused(call: Send, name: string, args: object) {
  const response = await call({ name, args });
  expect(response.status, name).toBe(200);
  expect(await response.json(), name).toMatchObject({
    result: { isError: true, content: [{ text: "Not found or no longer available." }] },
  });
}

it("treats foreign, missing and malformed staff and manager IDs alike", async () => {
  const { portal } = fixture();
  const foreign = await signInAs(portal.app, "admin", "beta");
  const other = (await caller(portal.app, "beta")(foreign, "GET", "/api/auth/me")).json().id;
  const check = await staffConnection(fixture, ["staff:write", "permissions:write"]);
  for (const id of [other, randomUUID(), "bad"]) {
    await refused(check, "add_staff", { ...invite, reportsToId: id });
    await refused(check, "add_staff", { ...invite, departmentId: id });
    await refused(check, "update_staff", { ...staff, id });
    await refused(check, "set_staff_active", { id, active: false });
    await refused(check, "assign_staff_to_manager", { id, reportsToId: admin });
    await refused(check, "assign_staff_to_manager", { id: admin, reportsToId: id });
    await refused(check, "set_staff_permissions", { id, changes });
  }
});

it("excludes passwords, arbitrary identity fields and Director handover", async () => {
  for (const [name, args] of [
    ["add_staff", { ...invite, password: "forbidden" }],
    ["add_staff", { ...invite, role: "director" }],
    ["update_staff", { ...staff, id: admin, email: "new@example.test" }],
    ["update_staff", { ...staff, id: admin, photoUrl: "invalid" }],
    ["set_staff_active", { id: admin, agencyId: randomUUID(), active: false }],
    ["set_role_permissions", { changes: [{ ...choice, role: "director" }] }],
  ] as const) {
    const reply = await (await send({ name, args })).json();
    expect(reply, name).not.toHaveProperty("result.structuredContent");
    expect(JSON.stringify(reply)).not.toContain("forbidden");
  }
});

it("protects the Director and rejects ambiguous permission edits and reporting loops", async () => {
  const {
    user: { id },
  } = fixture();
  await refused(send, "set_staff_active", { id, active: false });
  await refused(send, "update_staff", { ...staff, id });
  await refused(send, "set_staff_permissions", { id, changes });
  await refused(send, "assign_staff_to_manager", { id, reportsToId: admin });
  await refused(send, "assign_staff_to_manager", { id: admin, reportsToId: admin });
  await refused(send, "set_staff_permissions", { id: admin, changes: [choice, choice] });
  await refused(send, "set_role_permissions", {
    changes: [{ ...choice, role: "admin", permission: "staff.manage" }],
  });
  await refused(send, "set_role_permissions", {
    changes: [{ ...choice, role: "admin", permission: "unknown" }],
  });
});

it("does not widen old approvals and enforces delegated limits and permission loss", async () => {
  const { portal, cookie } = fixture();
  const call = caller(portal.app, "demo");
  const session = await signInAs(portal.app, "super_admin", "demo");
  const old = await staffConnection(fixture, ["profile:write"], session);
  const grant = async (id: string, permissions: string[], allowed: boolean | null) => {
    const result = await call(cookie, "PUT", "/api/settings/permissions/people/" + id, {
      changes: permissions.map((permission) => ({ permission, allowed })),
    });
    expect(result.statusCode, result.body).toBe(200);
  };
  await refused(send, "set_staff_permissions", {
    id: delegate,
    changes: [{ ...choice, permission: "staff.manage" }],
  });
  await grant(delegate, ["permissions.manage"], true);
  const listing = await (await old({ method: "tools/list" })).text();
  expect(listing).toContain("update_my_profile");
  expect(listing).not.toContain("add_staff");
  expect(listing).not.toContain("set_staff_permissions");
  // Keep a second write area so confirm_change remains available after revocation.
  const managed = await staffConnection(fixture, ["permissions:write", "profile:write"], session);
  await refused(managed, "set_role_permissions", { changes: [{ ...choice, role: "super_admin" }] });
  await refused(managed, "set_staff_permissions", {
    id: admin,
    changes: [{ ...choice, permission: "staff.manage" }],
  });
  await refused(managed, "set_staff_permissions", { id: delegate, changes });
  const tools = await (await managed({ method: "tools/list" })).text();
  for (const name of ["add_staff", "update_staff", "assign_staff_to_manager", "set_staff_active"]) {
    expect(tools).not.toContain(name);
  }
  const proof = await prepare(managed, "set_staff_permissions", { id: admin, changes });
  await grant(admin, ["settings.manage"], true);
  expect(await confirm(managed, proof)).toHaveProperty("result.isError", true);
  await grant(admin, ["settings.manage"], null);
  const pending = await prepare(managed, "set_staff_permissions", { id: admin, changes });
  await grant(delegate, ["permissions.manage"], null);
  expect(await confirm(managed, pending)).toHaveProperty("result.isError", true);
  expect(await (await managed({ method: "tools/list" })).text()).not.toContain(
    "set_staff_permissions",
  );
  expect(portal.mail.lastTo(invite.email)).toBeUndefined();
});

it("rechecks Director policy before applying a staff invitation", async () => {
  const proof = await prepare(send, "add_staff", invite);
  await allowApps(fixture().portal, everyApp, "demo", ["permissions:write"]);
  expect(await confirm(send, proof)).toHaveProperty("result.isError", true);
  expect(fixture().portal.mail.lastTo(invite.email)).toBeUndefined();
});
