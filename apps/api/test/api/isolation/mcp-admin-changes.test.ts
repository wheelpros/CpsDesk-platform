import { beforeAll, expect, it } from "vitest";
import {
  ADMIN_SCOPES,
  FORM_DELETION_SCOPES,
  PAGE_SCOPES,
  STAFF_ACCESS,
  TEAM_FORM_SCOPES,
  changeAreas,
  isClientScope,
  isPageTool,
  readAreas,
  type AccessScope,
} from "@cpsdesk/contracts";
import { z } from "zod";
import { mcpFixture } from "../support/mcp/fixture";
import { staffConnection } from "../support/mcp/staff-reads";
import { apply, confirm, prepare, type Send } from "../support/mcp/changes";
import { inspectProof } from "../support/mcp/confirmations.repository";
import { withoutAuditInsert } from "../support/mcp/audit-failure.repository";
import { caller } from "../support/people";

const fixture = mcpFixture(false, true, true, true, true, true, true);
const fields = { name: "Dina Zahra", role: "admin", departmentId: null, reportsToId: null };
const invitation = { ...fields, email: "dina@example.test" };
let send: Send;
beforeAll(async () => {
  send = await staffConnection(fixture, [...ADMIN_SCOPES]);
});
async function colleague(name: string) {
  const { portal, cookie } = fixture();
  const email = name.toLowerCase() + "@example.test";
  const reply = await caller(portal.app, "demo")(cookie, "POST", "/api/settings/staff", {
    ...fields,
    name,
    email,
  });
  expect(reply.statusCode).toBe(201);
  return { id: z.object({ id: z.uuid() }).parse(reply.json()).id, email };
}
async function lookup(search = "dina") {
  const { portal, cookie } = fixture();
  return (
    await caller(portal.app, "demo")(cookie, "GET", "/api/settings/staff?search=" + search)
  ).json().items;
}

it("paginates all 103 approved tools within the discovery budget", async () => {
  const apart: readonly AccessScope[] = [
    ...TEAM_FORM_SCOPES,
    ...FORM_DELETION_SCOPES,
    ...PAGE_SCOPES,
  ];
  const released = STAFF_ACCESS.filter((scope) => !apart.includes(scope));
  const all = await staffConnection(fixture, released);
  const names: string[] = [];
  const destructive: string[] = [];
  let cursor: string | undefined;
  for (let page = 0; page < 6; page++) {
    const body = await (await all({ method: "tools/list", params: { cursor } })).text();
    expect(Buffer.byteLength(body)).toBeLessThanOrEqual(65536);
    const { result } = z
      .object({
        result: z.object({
          tools: z.array(
            z.object({ name: z.string(), annotations: z.object({ destructiveHint: z.boolean() }) }),
          ),
          nextCursor: z.string().optional(),
        }),
      })
      .parse(JSON.parse(body));
    names.push(...result.tools.map((tool) => tool.name));
    destructive.push(
      ...result.tools.filter((t) => t.annotations.destructiveHint).map((t) => t.name),
    );
    cursor = result.nextCursor;
    if (!cursor) break;
  }
  expect(cursor).toBeUndefined();
  expect(names).toHaveLength(103);
  expect(destructive).toEqual(
    expect.arrayContaining([
      "respond_to_meeting",
      "cancel_meeting",
      "resend_booking_request",
      "withdraw_booking_request",
      "update_phase",
      "withdraw_phase_approval",
      "delete_phase",
      "update_website_address",
      "assign_staff_to_manager",
      "update_staff",
      "remove_login_slide",
    ]),
  );
  expect(destructive).not.toContain("add_staff");
  const expected = Object.entries({ ...readAreas, ...changeAreas })
    .filter(([name]) => !isPageTool(name))
    .filter(([, scope]) => !apart.includes(scope) && !isClientScope(scope))
    .map(([name]) => name);
  expect(names.sort()).toEqual(["whoami", ...expected, "confirm_change"].sort());
});

it("sends one invitation only after commit and never returns the invitation link", async () => {
  const { portal } = fixture();
  const proof = await prepare(send, "add_staff", invitation);
  expect(proof.summary).toContain(invitation.name);
  expect(await lookup()).toEqual([]);
  expect(portal.mail.lastTo(invitation.email)).toBeUndefined();
  const result = await (await send({ name: "confirm_change", args: proof }, true)).json();
  expect(result).toHaveProperty("result.structuredContent.status", "applied");
  expect(JSON.stringify(result)).not.toContain("token");
  expect(await confirm(send, proof)).toHaveProperty("result.structuredContent.status", "applied");
  await expect
    .poll(() => portal.mail.lastTo(invitation.email)?.text)
    .toContain("/accept-invitation#token=");
  expect(portal.mail.sent.filter((m) => m.to === invitation.email)).toHaveLength(1);
  expect(await lookup()).toMatchObject([{ name: fields.name, status: "invited" }]);
  const details = await inspectProof(portal, proof.code);
  expect(details?.row.details).toBeNull();
  expect(details?.events.map((e) => e.action)).toEqual(["staff.invited"]);
  expect(await (await send({ name: "add_staff", args: invitation })).json()).toHaveProperty(
    "result.isError",
    true,
  );
});

it("preserves unrelated staff fields and refuses stale status proposals", async () => {
  const { user } = fixture();
  const { id, email } = await colleague("Editor");
  const pending = await prepare(send, "set_staff_active", { id, active: false });
  expect(pending.summary).toContain("Editor");
  await apply(send, "update_staff", { ...fields, id, name: "Editor Updated", role: "super_admin" });
  expect(await confirm(send, pending)).toHaveProperty("result.isError", true);
  const proof = await prepare(send, "assign_staff_to_manager", { id, reportsToId: user.id });
  expect(proof.summary).toContain(`reports to id = "${user.name}" ("${user.id}")`);
  expect(proof.summary).toContain("current record");
  expect(await confirm(send, proof)).toHaveProperty("result.structuredContent.id", id);
  expect(await lookup("editor")).toMatchObject([
    {
      name: "Editor Updated",
      role: "super_admin",
      email,
      reportsTo: { id: user.id },
    },
  ]);
  await apply(send, "set_staff_active", { id, active: false });
  expect((await lookup("editor"))[0].status).toBe("deactivated");
  await apply(send, "set_staff_active", { id, active: true });
  // They never joined, and no invitation link of theirs works.
  expect((await lookup("editor"))[0].status).toBe("expired");
});

it("shows all role and person permission differences, including resets and stale edits", async () => {
  const { id } = await colleague("Reviewer");
  const permission = "announcements.send";
  const changes = [
    { role: "admin", permission, allowed: true },
    { role: "admin", permission: "pages.forms", allowed: false },
  ];
  const role = await prepare(send, "set_role_permissions", { changes });
  for (const field of [
    'was = "Deny (default)"',
    'will be = "Allow (role)"',
    '"Send announcements" ("announcements.send")',
    '"pages.forms"',
    "Deny (role)",
  ])
    expect(role.summary).toContain(field);
  expect(await confirm(send, role)).toHaveProperty("result.structuredContent.status", "applied");
  const reset = await prepare(send, "set_role_permissions", {
    changes: [{ role: "admin", permission, allowed: null }],
  });
  expect(reset.summary).toContain("Deny (default)");
  expect(await confirm(send, reset)).toHaveProperty("result.structuredContent.status", "applied");
  const person = { id, changes: [{ permission, allowed: false }] };
  const proof = await prepare(send, "set_staff_permissions", person);
  expect(proof.summary).toContain(`id = "Reviewer" ("${id}")`);
  expect(proof.summary).toContain("Deny (override)");
  const stale = await prepare(send, "set_staff_permissions", person);
  expect(await confirm(send, proof)).toHaveProperty("result.structuredContent.id", id);
  expect(await confirm(send, stale)).toHaveProperty("result.isError", true);
  const restore = await prepare(send, "set_staff_permissions", {
    id,
    changes: [{ permission, allowed: null }],
  });
  expect(restore.summary).toContain("Deny (override)");
  expect(restore.summary).toContain("(inherited)");
  expect(await confirm(send, restore)).toHaveProperty("result.structuredContent.id", id);
});

it("rejects an invitation after a role edit and a permission change after deactivation", async () => {
  const { id } = await colleague("Operator");
  const owner = await staffConnection(fixture, ["staff:write", "permissions:write"]);
  const pending = await prepare(owner, "add_staff", {
    ...invitation,
    role: "account_manager",
    email: "pending@example.test",
  });
  const permission = "announcements.send";
  await apply(owner, "set_role_permissions", {
    changes: [{ permission, role: "account_manager", allowed: true }],
  });
  const stale = {
    result: {
      isError: true,
      content: [{ text: "The record or access changed. Prepare a new summary." }],
    },
  };
  expect(await confirm(owner, pending)).toMatchObject(stale);
  expect(fixture().portal.mail.lastTo("pending@example.test")).toBeUndefined();
  const change = await prepare(owner, "set_staff_permissions", {
    id,
    changes: [{ permission, allowed: true }],
  });
  await apply(owner, "set_staff_active", { id, active: false });
  expect(await confirm(owner, change)).toMatchObject(stale);
});

it("sends no email if recording the confirmed call fails", async () => {
  const { portal } = fixture();
  const email = "never@example.test";
  const proof = await prepare(send, "add_staff", { ...invitation, name: "Unsent", email });
  await withoutAuditInsert(portal, () => send({ name: "confirm_change", args: proof }));
  expect((await inspectProof(portal, proof.code))?.row.result).toBeNull();
  expect(portal.mail.lastTo(email)).toBeUndefined();
  expect(await lookup("unsent")).toHaveLength(0);
});
