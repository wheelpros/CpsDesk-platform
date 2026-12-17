import { randomUUID } from "node:crypto";
import { beforeAll, expect, it, vi } from "vitest";
import { mcpFixture } from "../support/mcp/fixture";
import { staffConnection } from "../support/mcp/staff-reads";
import { apply, confirm, prepare, type Send } from "../support/mcp/changes";
import { coreRecords } from "../support/mcp/core-records";
import { inspectProof } from "../support/mcp/confirmations.repository";
import { withoutAuditInsert } from "../support/mcp/audit-failure.repository";
import { hostOf, originOf, signIn } from "../support/test-app";
import { caller, signInAs } from "../support/people";
import { multipartFile } from "../support/multipart";
import { pdf } from "../projects/project-file-fixture";

const fixture = mcpFixture(false, true, true, true, true, true, true);
let send: Send;
let args: { projectId: string; id: string };
let path: string;
beforeAll(async () => {
  const { portal, cookie } = fixture();
  const { project, phase } = await coreRecords(portal, "demo", cookie);
  args = { projectId: project, id: phase };
  path = "/api/projects/" + project + "/phases/" + phase;
  send = await staffConnection(fixture, ["phase_deletion:write"]);
});

it("requires separate deletion approval even for existing phase editors", async () => {
  const editor = await staffConnection(fixture, ["phases:write"]);
  const listing = await (await editor({ method: "tools/list" })).text();
  expect(listing).toContain("update_phase");
  expect(listing).not.toContain("delete_phase");
  const { portal } = fixture();
  const other = await signInAs(portal.app, "admin", "demo");
  const colleague = await staffConnection(fixture, ["phase_deletion:write"], other);
  expect(await (await colleague({ name: "delete_phase", args })).json()).toHaveProperty(
    "result.isError",
    true,
  );
});

it("does not grant new phase rights to an older connection when a Director edits permissions", async () => {
  const { portal } = fixture();
  const session = await signInAs(portal.app, "super_admin", "demo");
  const id: string = (await caller(portal.app, "demo")(session, "GET", "/api/auth/me")).json().id;
  const owner = await staffConnection(fixture, ["permissions:write"]);
  const permissions = async (allowed: boolean) =>
    apply(owner, "set_staff_permissions", {
      id,
      changes: [
        { permission: "projects.view_all", allowed: true },
        { permission: "tasks.edit_any", allowed },
      ],
    });
  await permissions(false);
  const old = await staffConnection(fixture, ["phase_deletion:write"], session);
  await permissions(true);
  expect(await (await old({ name: "delete_phase", args })).json()).toHaveProperty(
    "result.isError",
    true,
  );
  const fresh = await staffConnection(fixture, ["phase_deletion:write"], session);
  const pending = await prepare(fresh, "delete_phase", args);
  await permissions(false);
  expect(await confirm(fresh, pending)).toHaveProperty("result.isError", true);
});

it("returns the same refusal for foreign, unknown and malformed project and phase IDs", async () => {
  const { portal } = fixture();
  const foreign = await coreRecords(portal, "beta", await signIn(portal.app, "beta"));
  const missing = randomUUID();
  for (const input of [
    { projectId: foreign.project, id: foreign.phase },
    { ...args, id: foreign.phase },
    { ...args, projectId: foreign.project },
    { ...args, id: missing },
    { ...args, projectId: missing },
    { ...args, id: "bad" },
    { ...args, projectId: "bad" },
  ]) {
    const reply = await (await send({ name: "delete_phase", args: input })).json();
    expect(reply).toMatchObject({
      result: { isError: true, content: [{ text: "Not found or no longer available." }] },
    });
  }
});

it("names all losses, rejects a new file, and preserves storage on rollback", async () => {
  const { portal, user, cookie } = fixture();
  const get = () => caller(portal.app, "demo")(cookie, "GET", path);
  const stale = await prepare(send, "delete_phase", args);
  const { payload, contentType } = multipartFile("file", pdf("campaign.pdf"));
  const put = vi.spyOn(portal.store, "put");
  const file = await portal.app.inject({
    method: "POST",
    url: path + "/files?kind=team",
    payload,
    headers: {
      host: hostOf("demo"),
      origin: originOf("demo"),
      cookie,
      "content-type": contentType,
    },
  });
  expect(file.statusCode, file.body).toBe(201);
  const key = put.mock.calls[0]![0];
  put.mockRestore();
  expect(await confirm(send, stale)).toHaveProperty("result.isError", true);
  const proof = await prepare(send, "delete_phase", args);
  for (const field of ["Review", "campaign.pdf", user.name, "assignments", "todo"])
    expect(proof.summary).toContain(field);
  for (const hidden of [key, "private note"]) expect(proof.summary).not.toContain(hidden);
  await withoutAuditInsert(portal, () => send({ name: "confirm_change", args: proof }));
  expect((await get()).statusCode).toBe(200);
  expect(await portal.store.get(key)).not.toBeNull();
  const next = await prepare(send, "delete_phase", args);
  expect(await confirm(send, next)).toHaveProperty("result.structuredContent.id", args.id);
  expect((await get()).statusCode).toBe(404);
  expect(await portal.store.get(key)).toBeNull();
  expect((await inspectProof(portal, next.code))?.events.map((e) => e.action)).toContain(
    "phase.deleted",
  );
});
