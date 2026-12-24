import { randomUUID } from "node:crypto";
import { beforeAll, expect, it } from "vitest";
import { READ_SCOPES, teamWorkOutput } from "@cpsdesk/contracts";
import { pageToolsFixture } from "../../support/mcp/fixture";
import type { Send } from "../../support/mcp/changes";
import { discoveredTools } from "../../support/mcp/discovery";
import { allow, read } from "../../support/mcp/page-tools";
import { staffConnection } from "../../support/mcp/staff-reads";
import { staffRecords, type Records } from "../../support/mcp/staff-records";
import { caller, signInAs } from "../../support/people";

const fixture = pageToolsFixture();
let own: Records;
let foreign: Records;
let director: Send;

beforeAll(async () => {
  const { portal } = fixture();
  own = await staffRecords(portal, "demo");
  foreign = await staffRecords(portal, "beta");
  director = await staffConnection(fixture, ["team_work:read"]);
});

const teamWork = async (send: Send, args: object = {}) =>
  teamWorkOutput.parse(await read(send, "list_team_work", args));

async function everyTask(send: Send) {
  const items = [];
  for (let page = 1; ; page++) {
    const reply = await teamWork(send, { page });
    items.push(...reply.items);
    if (!reply.items.length || items.length >= reply.total) return JSON.stringify(items);
  }
}

it("lists the agency's team tasks and none of another agency's", async () => {
  const tasks = await everyTask(director);
  expect(tasks).toContain(own.phase);
  expect(tasks).toContain(own.lead);
  for (const id of Object.values(foreign)) expect(tasks).not.toContain(id);
  expect(tasks).not.toContain("photoUrl");
});

it("answers a foreign, missing or malformed person with the same empty list", async () => {
  const replies = new Set<string>();
  for (const personId of [foreign.memberId, foreign.reviewer, randomUUID(), "bad"])
    replies.add(JSON.stringify(await teamWork(director, { personId })));
  expect(replies.size).toBe(1);
  expect([...replies][0]).toContain('"total":0');
});

it("needs its own approval and stays within what was held at approval", async () => {
  const { portal } = fixture();
  const others = await discoveredTools(await staffConnection(fixture, [...READ_SCOPES]));
  expect(others.map((tool) => tool.name)).not.toContain("list_team_work");

  const colleague = await signInAs(portal.app, "account_manager", "demo");
  const me = await caller(portal.app, "demo")(colleague, "GET", "/api/auth/me");
  const id: string = me.json().id;
  await allow(fixture, id, "team.overview", true);
  try {
    const send = await staffConnection(fixture, ["team_work:read"], colleague);
    expect(await everyTask(send)).not.toContain('"type":"report"');
    await allow(fixture, id, "reports.view_all", true);
    expect(await everyTask(send)).not.toContain(own.report);
    await allow(fixture, id, "team.overview", null);
    const reply = await (await send({ name: "list_team_work" })).json();
    expect(reply).not.toHaveProperty("result.structuredContent");
  } finally {
    await allow(fixture, id, "reports.view_all", null);
    await allow(fixture, id, "team.overview", null);
  }
});
