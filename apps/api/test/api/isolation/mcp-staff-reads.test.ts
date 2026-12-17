import { clientReadAreas } from "@cpsdesk/contracts";
import { agencyIdOf } from "../support/people";
import { beforeAll, expect, it } from "vitest";
import { z } from "zod";
import { readNames, contentWarning, staffReadAreas } from "@cpsdesk/contracts";
import { mcpFixture } from "../support/mcp/fixture";
import { staffConnection } from "../support/mcp/staff-reads";
import { hidden, message, staffRecords, type Records } from "../support/mcp/staff-records";

const fixture = mcpFixture(false, true, true);
let own: Records;
beforeAll(async () => {
  own = await staffRecords(fixture().portal, "demo");
});

function inputs() {
  const from = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  const args: Record<keyof typeof staffReadAreas, object> = {
    get_my_client_note: { id: own.clientId },
    list_content: { stage: "awaiting" },
    get_content: { id: own.post },
    list_content_types: {},
    list_content_teammates: { id: own.post },
    list_forms: {},
    get_form: { id: own.form },
    list_forms_awaiting_review: {},
    list_form_responses: {},
    get_form_response: { id: own.form },
    list_inquiries: {},
    get_inquiry_form: { id: own.inquiry },
    list_inquiry_leads: { from, inquiryId: own.inquiry },
    get_inquiry_lead: { id: own.lead },
    list_my_activity_reports: {},
    get_activity_report: { id: own.report },
    list_team_activity_reports: {},
    list_activity_report_reviewers: {},
    list_messages: {},
    read_chat: { id: own.chat },
    list_message_people: {},
    list_client_chats: {},
    read_client_chat: { id: own.clientChat },
    get_tracking: {},
    get_ai_activity: {},
    get_settings: {},
    get_permissions: {},
    get_weekly_summary: { from },
  };
  return args;
}

it("offers all 44 read-only tools on a fully approved connection", async () => {
  const send = await staffConnection(fixture);
  const res = await send({ method: "tools/list" });
  expect(res.status).toBe(200);
  const { result } = z
    .object({
      result: z.object({
        tools: z.array(
          z.object({ name: z.string(), annotations: z.object({ readOnlyHint: z.literal(true) }) }),
        ),
      }),
    })
    .parse(await res.json());
  expect(result.tools.map((t) => t.name).sort()).toEqual(
    ["whoami", ...readNames.filter((n) => !(n in clientReadAreas))].sort(),
  );
});

it("executes all staff reads with safe replies and no read receipts", async () => {
  const send = await staffConnection(fixture);
  const results = new Map<string, unknown>();
  for (const [name, input] of Object.entries(inputs())) {
    const reply = await send({ name, args: input });
    const rpc = await reply.json();
    expect(rpc, name).toHaveProperty("result.structuredContent.warning", contentWarning);
    const { result } = z
      .object({
        result: z.object({
          content: z.array(z.object({ text: z.string() })),
          structuredContent: z.object({
            warning: z.string(),
            untrusted_content: z.record(z.string(), z.unknown()),
          }),
        }),
      })
      .parse(rpc);
    const text = result.content[0]!.text;
    expect(JSON.parse(text)).toEqual(result.structuredContent);
    expect(text).not.toContain(hidden);
    expect(text).not.toMatch(
      /photoUrl|downloadUrl|storageKey|workNote|password|sam@example|@demo.test/,
    );
    results.set(name, result.structuredContent.untrusted_content);
  }
  expect(results.get("get_my_client_note")).toEqual({ note: "Only my note" });
  expect(results.get("list_content")).toMatchObject({
    items: [{ id: own.post, stage: "awaiting" }],
  });
  expect(results.get("get_form_response")).toMatchObject({
    answers: { items: [{ text: "Furniture" }] },
  });
  expect(results.get("list_inquiry_leads")).toMatchObject({ items: [{ id: own.lead }] });
  expect(results.get("get_weekly_summary")).toMatchObject({ completedPhases: 1 });
  for (const name of ["read_chat", "read_client_chat"])
    expect(results.get(name)).toMatchObject({ items: [{ body: message }] });
  for (const name of ["list_messages", "list_client_chats"]) {
    const reply = await send({ name });
    expect(await reply.json()).toMatchObject({
      result: { structuredContent: { untrusted_content: results.get(name) } },
    });
  }
});

it("does not silently accept an agency override on any staff read", async () => {
  const send = await staffConnection(fixture);
  const agencyId = await agencyIdOf(fixture().portal.app, "beta");
  for (const [name, input] of Object.entries(inputs())) {
    const reply = await send({ name, args: { ...input, agencyId } });
    expect(reply.status).toBe(200);
    expect(await reply.json(), name).not.toHaveProperty("result.structuredContent");
  }
});
