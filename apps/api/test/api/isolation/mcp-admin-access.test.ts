import { randomUUID } from "node:crypto";
import { expect, it, beforeAll } from "vitest";
import { ADMIN_SCOPES } from "@cpsdesk/contracts";
import { staffConnection } from "../support/mcp/staff-reads";
import { confirm, prepare, type Send } from "../support/mcp/changes";
import { mcpFixture } from "../support/mcp/fixture";
import { caller, signInAs } from "../support/people";
import { allowApps, everyApp } from "../support/mcp/policy";
import { DIRECTOR_KEYS, storeOldGrants } from "../settings/director-grants";

const fixture = mcpFixture(false, true, true, true, true, true, true);
let send: Send;
let admin: string;
let superAdmin: string;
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
  superAdmin = await idOf("super_admin");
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

it("hands the Director's keys to nobody", async () => {
  for (const permission of DIRECTOR_KEYS) {
    const handOut = { changes: [{ permission, allowed: true }] };
    await refused(send, "set_staff_permissions", { id: superAdmin, ...handOut });
    await refused(send, "set_role_permissions", {
      changes: [{ permission, allowed: true, role: "admin" }],
    });
  }
});

it("ignores grants of the Director's keys stored by an older version", async () => {
  const { portal } = fixture();
  await storeOldGrants(portal, "demo", superAdmin);
  const session = await signInAs(portal.app, "super_admin", "demo");
  const colleague = await staffConnection(fixture, ["profile:write"], session);
  const listing = await (await colleague({ method: "tools/list" })).text();
  expect(listing).toContain("update_my_profile");
  for (const name of ["add_staff", "set_staff_permissions", "set_role_permissions"]) {
    expect(listing).not.toContain(name);
  }
});

it("refuses a confirmed change once the person's permissions moved on", async () => {
  const { portal, cookie } = fixture();
  const proof = await prepare(send, "set_staff_permissions", { id: admin, changes });
  const moved = await caller(portal.app, "demo")(
    cookie,
    "PUT",
    `/api/settings/permissions/people/${admin}`,
    { changes },
  );
  expect(moved.statusCode, moved.body).toBe(200);
  expect(await confirm(send, proof)).toHaveProperty("result.isError", true);
});

it("rechecks Director policy before applying a staff invitation", async () => {
  const proof = await prepare(send, "add_staff", invite);
  await allowApps(fixture().portal, everyApp, "demo", ["permissions:write"]);
  expect(await confirm(send, proof)).toHaveProperty("result.isError", true);
  expect(fixture().portal.mail.lastTo(invite.email)).toBeUndefined();
});
