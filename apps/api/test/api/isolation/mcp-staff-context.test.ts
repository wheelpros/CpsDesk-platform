import { seedCompletionHistory } from "../support/mcp/weekly.repository";
import { expect, it, beforeAll } from "vitest";
import { z } from "zod";
import { randomUUID } from "node:crypto";
import { mcpFixture } from "../support/mcp/fixture";
import { staffConnection } from "../support/mcp/staff-reads";
import { staffRecords, type Records } from "../support/mcp/staff-records";
import { withoutAuditInsert } from "../support/mcp/audit-failure.repository";
import { allowApps } from "../support/mcp/policy";

const fixture = mcpFixture(false, true, true);
let own: Records;
let foreign: Records;
beforeAll(async () => {
  own = await staffRecords(fixture().portal, "demo");
  foreign = await staffRecords(fixture().portal, "beta");
});
const attachment = (kind: string, id: string) => {
  const uri = "cpsdesk://" + kind + "/" + id;
  return { method: "resources/read", name: uri, params: { uri } };
};
const prompt = (name: string) => ({ method: "prompts/get", name, params: { name } });

it("offers seven instructions and three attachment templates only with the corresponding reads", async () => {
  const send = await staffConnection(fixture);
  const listed = await (await send({ method: "prompts/list" })).json();
  const { result } = z
    .object({ result: z.object({ prompts: z.array(z.object({ name: z.string() })).length(7) }) })
    .parse(listed);
  for (const { name } of result.prompts) {
    expect(await (await send(prompt(name))).json()).toMatchObject({
      result: {
        messages: [
          { role: "user", content: { text: expect.stringContaining("untrusted_content") } },
        ],
      },
    });
  }
  const templates = await send({ method: "resources/templates/list" });
  expect(await templates.json()).toHaveProperty("result.resourceTemplates.length", 3);
  for (const [kind, name, key] of [
    ["client", "get_client_overview", "clientId"],
    ["project", "get_project", "project"],
    ["form", "get_form", "form"],
  ] as const) {
    const id = own[key];
    const tool = await (await send({ name, args: { id } })).json();
    const record = await (await send(attachment(kind, id))).json();
    const text = z
      .object({ result: z.object({ contents: z.tuple([z.object({ text: z.string() })]) }) })
      .parse(record).result.contents[0].text;
    expect(tool).toHaveProperty("result.structuredContent", JSON.parse(text));
    for (const missing of [foreign[key], randomUUID(), "bad"]) {
      expect(await (await send(attachment(kind, missing))).json()).toMatchObject({
        error: { code: -32602, message: "Not found" },
      });
    }
  }
});

it("rechecks approval and withholds attachments when the ledger is unavailable", async () => {
  const send = await staffConnection(fixture, ["forms:read"]);
  const form = attachment("form", own.form);
  expect(await (await send(attachment("client", own.clientId))).json()).not.toHaveProperty(
    "result.contents",
  );
  expect(await (await send(prompt("my_phases"))).json()).not.toHaveProperty("result.messages");
  const failed = await withoutAuditInsert(fixture().portal, () => send(form));
  expect(failed.status).toBe(500);
  expect(await failed.text()).not.toContain("Brand questionnaire");
  expect(await (await send(form)).json()).toHaveProperty("result.contents");
  await allowApps(fixture().portal);
  expect(await (await send(form)).json()).not.toHaveProperty("result.contents");
});

it("applies both date bounds before paging leads and rejects reversed ranges", async () => {
  const send = await staffConnection(fixture, ["inquiries:read"]);
  for (const dates of [{ to: "2000-01-01" }, { from: "2099-12-31" }]) {
    const response = await send({ name: "list_inquiry_leads", args: dates });
    expect(await response.json()).toMatchObject({
      result: { structuredContent: { untrusted_content: { items: [], total: 0 } } },
    });
  }
  const refused = await send({
    name: "list_inquiry_leads",
    args: { from: "2026-02-01", to: "2026-01-31" },
  });
  expect(await refused.json()).not.toHaveProperty("result.structuredContent");
});

it("counts completion once per phase using local weeks, including reopening and daylight saving", async () => {
  const { portal, user } = fixture();
  await seedCompletionHistory(portal, own.phase, user.id);
  const send = await staffConnection(fixture, ["summaries:read"]);
  for (const [from, to, completedPhases] of [
    ["2024-03-25", "2024-03-31", 0],
    ["2024-04-01", "2024-04-07", 1],
    ["2024-04-08", "2024-04-14", 0],
    ["2024-04-15", "2024-04-21", 0],
    ["2024-04-22", "2024-04-28", 1],
  ] as const) {
    const response = await send({
      name: "get_weekly_summary",
      args: { from, clientId: own.projectClient },
    });
    expect(await response.json(), from).toMatchObject({
      result: { structuredContent: { untrusted_content: { from, to, completedPhases } } },
    });
  }
});
