import { randomUUID } from "node:crypto";
import { Logger } from "@nestjs/common";
import { beforeAll, expect, it, vi } from "vitest";
import { z } from "zod";
import type { ReadName } from "@cpsdesk/contracts";
import { ActivityRepository } from "../../../src/modules/mcp/activity/activity.repository";
import { ActivityService } from "../../../src/modules/mcp/activity/activity.service";
import { FormsService } from "../../../src/modules/forms/build/forms.service";
import { inDays } from "../reports/reports-testbed";
import { mcpFixture } from "../support/mcp/fixture";
import { staffConnection } from "../support/mcp/staff-reads";
import { staffRecords, type Records } from "../support/mcp/staff-records";
import { agencyIdOf, caller } from "../support/people";
import { signIn } from "../support/test-app";

const fixture = mcpFixture(false, true, true);
const page = z.object({ items: z.array(z.unknown()), total: z.number() });
type Send = Awaited<ReturnType<typeof staffConnection>>;

async function agencyRecords(host: string) {
  const { portal } = fixture();
  const records = await staffRecords(portal, host);
  const call = caller(portal.app, host);
  const director = await signIn(portal.app, host);
  const requested = await call(director, "POST", "/api/activity-reports/requests", {
    title: "Week 50",
    personIds: [records.reviewer],
    dueDate: inDays(2),
    activities: [{ title: "Sort the post", details: null }],
  });
  const [teamReport] = z.object({ ids: z.array(z.uuid()) }).parse(requested.json()).ids;
  const tracking = await call(director, "GET", "/api/audit-events");
  const [event] = z
    .object({ items: z.array(z.object({ id: z.uuid() })) })
    .parse(tracking.json()).items;
  return { ...records, teamReport: teamReport!, event: event!.id };
}

async function connectedCall(host: string) {
  const { app } = fixture().portal;
  const agencyId = await agencyIdOf(app, host);
  const attempt = { requestId: randomUUID(), operation: "whoami", durationMs: 1 };
  await app.get(ActivityRepository).record(agencyId, { ...attempt, outcome: "success" });
  return (await app.get(ActivityService).list(agencyId, { page: 1 })).items[0]!.id;
}

async function read(send: Send, name: ReadName, args: object = {}) {
  const reply = await send({ name, args });
  const body = z.object({
    result: z.object({ structuredContent: z.object({ untrusted_content: z.unknown() }) }),
  });
  return body.parse(await reply.json()).result.structuredContent.untrusted_content;
}

async function everyRow(send: Send, name: ReadName) {
  const rows: unknown[] = [];
  for (let number = 1; ; number++) {
    const { items, total } = page.parse(await read(send, name, { page: number }));
    rows.push(...items);
    if (!items.length || rows.length >= total) return JSON.stringify(rows);
  }
}

let own: Records & { teamReport: string; event: string };
let foreign: typeof own;
beforeAll(async () => {
  own = await agencyRecords("demo");
  foreign = await agencyRecords("beta");
});

it("lists this agency's records and none of another agency's", async () => {
  const send = await staffConnection(fixture);
  for (const [name, key] of [
    ["list_inquiries", "inquiry"],
    ["list_my_activity_reports", "report"],
    ["list_team_activity_reports", "teamReport"],
    ["list_activity_report_reviewers", "reviewer"],
    ["list_messages", "chat"],
    ["list_message_people", "reviewer"],
    ["list_client_chats", "clientChat"],
    ["get_tracking", "event"],
  ] as const) {
    const rows = await everyRow(send, name);
    expect(rows, name).toContain(own[key]);
    expect(rows, name).not.toContain(foreign[key]);
  }
});

it("keeps connected app activity and company settings inside the agency", async () => {
  const { portal, cookie } = fixture();
  const ownCall = await connectedCall("demo");
  const foreignCall = await connectedCall("beta");
  const send = await staffConnection(fixture);
  const activity = await everyRow(send, "get_ai_activity");
  expect(activity).toContain(ownCall);
  expect(activity).not.toContain(foreignCall);

  const company = async (host: string, session: string) =>
    (await caller(portal.app, host)(session, "GET", "/api/settings/company")).json().name;
  const name = await company("demo", cookie);
  expect(name).not.toBe(await company("beta", await signIn(portal.app, "beta")));
  expect(await read(send, "get_settings")).toMatchObject({ name });
});

it("logs only the kind of error when attaching a record breaks", async () => {
  const send = await staffConnection(fixture, ["forms:read"]);
  const broken = vi
    .spyOn(FormsService.prototype, "visible")
    .mockRejectedValue(new TypeError("select title from forms"));
  const logged = vi.spyOn(Logger.prototype, "error");
  try {
    const uri = "cpsdesk://form/" + own.form;
    const reply = await send({ method: "resources/read", name: uri, params: { uri } });
    const body = await reply.text();
    expect(body).toContain("Unable to read this data. Try again later.");
    expect(body).not.toContain("select title");
    expect(logged).toHaveBeenCalledWith({
      event: "mcp_read_failed",
      operation: "get_form",
      requestId: expect.any(String),
      errorType: "TypeError",
    });
    expect(JSON.stringify(logged.mock.calls)).not.toContain("select title");
  } finally {
    broken.mockRestore();
    logged.mockRestore();
  }
});
