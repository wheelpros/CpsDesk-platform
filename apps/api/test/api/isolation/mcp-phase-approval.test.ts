import { beforeAll, expect, it } from "vitest";
import type { Permission } from "@cpsdesk/permissions";
import { mcpFixture } from "../support/mcp/fixture";
import { apply, confirm, prepare, type Send } from "../support/mcp/changes";
import { discoveredTools } from "../support/mcp/discovery";
import { staffConnection } from "../support/mcp/staff-reads";
import { staffRecords, type Records } from "../support/mcp/staff-records";
import { caller, signInAs } from "../support/people";

const fixture = mcpFixture(false, true, true, true, false, true);
let own: Records;
let admin: { id: string; cookie: string };

const call = (cookie: string, method: "GET" | "PUT", url: string, body?: object) =>
  caller(fixture().portal.app, "demo")(cookie, method, url, body);
const connect = () => staffConnection(fixture, ["phases:write"], admin.cookie);
const toolNames = async (send: Send) => (await discoveredTools(send)).map((tool) => tool.name);
const target = () => ({ projectId: own.project, id: own.phase });
const approval = async () =>
  (await call(fixture().cookie, "GET", `/api/projects/${own.project}/phases/${own.phase}`)).json()
    .approval;

async function grant(permission: Permission, allowed: boolean | null) {
  const url = `/api/settings/permissions/people/${admin.id}`;
  const reply = await call(fixture().cookie, "PUT", url, { changes: [{ permission, allowed }] });
  expect(reply.statusCode, reply.body).toBe(200);
}

beforeAll(async () => {
  own = await staffRecords(fixture().portal, "demo");
  const cookie = await signInAs(fixture().portal.app, "admin", "demo");
  admin = { cookie, id: (await call(cookie, "GET", "/api/auth/me")).json().id };
  await grant("projects.view_all", true);
  await grant("tasks.edit_any", true);
});

it("asks and withdraws only for someone holding tasks.ask_approval, checked again on confirm", async () => {
  const editor = await connect();
  const ask = { ...target(), note: null, memberId: null };
  const without = await toolNames(editor);
  expect(without).toContain("update_phase");
  expect(without).not.toContain("ask_phase_approval");
  expect(without).not.toContain("withdraw_phase_approval");
  expect(await (await editor({ name: "ask_phase_approval", args: ask })).json()).not.toHaveProperty(
    "result.structuredContent",
  );

  await grant("tasks.ask_approval", true);
  expect(await toolNames(editor)).not.toContain("ask_phase_approval");
  const asker = await connect();
  const revoked = await prepare(asker, "ask_phase_approval", ask);
  await grant("tasks.ask_approval", null);
  expect(await confirm(asker, revoked)).toHaveProperty("result.isError", true);
  expect(await approval()).toBeNull();

  await grant("tasks.ask_approval", true);
  await apply(asker, "ask_phase_approval", ask);
  const withdrawal = await prepare(asker, "withdraw_phase_approval", target());
  await grant("tasks.ask_approval", null);
  expect(await confirm(asker, withdrawal)).toHaveProperty("result.isError", true);
  expect(await approval()).toBe("pending");
});
