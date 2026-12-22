import { expect, it, beforeAll } from "vitest";
import { z } from "zod";
import {
  READ_SCOPES,
  WRITE_SCOPES,
  coreReadAreas,
  personalAreas,
  staffReadAreas,
} from "@cpsdesk/contracts";
import { mcpFixture } from "../support/mcp/fixture";
import { staffConnection } from "../support/mcp/staff-reads";
import { staffRecords, type Records } from "../support/mcp/staff-records";
import { apply, prepare, confirm, type Send } from "../support/mcp/changes";
import { formBody } from "../support/form-fixtures";
import { inquiryInput } from "../support/inquiry-fixtures";
import { NO_ANSWERS, activity } from "../reports/reports-testbed";
import { caller } from "../support/people";

const fixture = mcpFixture(false, true, true, true);
let own: Records;
let send: Send;
beforeAll(async () => {
  own = await staffRecords(fixture().portal, "demo");
  send = await staffConnection(fixture, [...READ_SCOPES, ...WRITE_SCOPES]);
});
async function get(path: string) {
  const { cookie, portal } = fixture();
  const response = await caller(portal.app, "demo")(cookie, "GET", "/api/" + path);
  expect(response.statusCode, path).toBe(200);
  return response.json();
}
it("lists every tool, including confirmation with change annotations", async () => {
  const response = await send({ method: "tools/list" });
  expect(response.status).toBe(200);
  const { result } = z
    .object({
      result: z.object({
        tools: z.array(
          z.object({
            name: z.string(),
            title: z.string().trim().min(1),
            annotations: z.object({
              readOnlyHint: z.boolean(),
              destructiveHint: z.boolean(),
              openWorldHint: z.boolean(),
            }),
          }),
        ),
      }),
    })
    .parse(await response.json());
  expect(result.tools.map((t) => t.name).sort()).toEqual(
    [
      "whoami",
      ...Object.keys({ ...coreReadAreas, ...staffReadAreas, ...personalAreas }),
      "confirm_change",
    ].sort(),
  );
  expect(result.tools.filter((t) => !t.annotations.readOnlyHint)).toHaveLength(19);
  expect(
    result.tools
      .filter((t) => t.annotations.destructiveHint)
      .map((t) => t.name)
      .sort(),
  ).toEqual(["confirm_change", "remove_report_activity", "save_my_client_note"]);
});
it("marks only own items as read without a code", async () => {
  for (const [name, args] of [
    ["mark_notifications_read", { all: true }],
    ["mark_chat_read", { id: own.chat, seq: 1 }],
    ["mark_client_chat_read", { id: own.clientChat, seq: 1 }],
  ] as const) {
    expect(await (await send({ name, args })).json(), name).toHaveProperty(
      "result.structuredContent.status",
      "applied",
    );
  }
  expect(
    await (await send({ name: "mark_chat_read", args: { id: own.clientChat, seq: 1 } })).json(),
  ).not.toHaveProperty("result.structuredContent");
});
it("saves the caller's private note and own phase status only after confirmation", async () => {
  const args = { id: own.clientId, body: "Private update" };
  const proof = await prepare(send, "save_my_client_note", args);
  expect(proof.summary).toContain(args.body);
  const client = await get("clients/" + own.clientId);
  expect(proof.summary).toContain('id = "' + client.name + '" ("' + own.clientId + '")');
  const note = async () =>
    await (await send({ name: "get_my_client_note", args: { id: own.clientId } })).json();
  expect(await note()).toHaveProperty(
    "result.structuredContent.untrusted_content.note",
    "Only my note",
  );
  expect(await confirm(send, proof)).toHaveProperty("result.structuredContent.status", "applied");
  expect(await note()).toHaveProperty("result.structuredContent.untrusted_content.note", args.body);
  const phase = { projectId: own.project, id: own.phase, status: "in_progress" };
  const { summary } = await prepare(send, "set_my_phase_status", phase);
  const { title } = await get("projects/" + own.project);
  expect(summary).toContain('project id = "' + title + '"');
  await apply(send, "set_my_phase_status", phase);
  expect(await get("projects/" + own.project + "/phases/" + own.phase)).toMatchObject({
    teammates: [{ status: "in_progress" }],
  });
  const estimate = { projectId: own.project, id: own.phase, estimateMinutes: 90 };
  await apply(send, "set_my_phase_estimate", estimate);
  expect(await get("projects/" + own.project)).toMatchObject({
    estimate: { minutes: 90, missing: 0 },
  });
});
it("creates and updates a draft and changes only the caller's own part", async () => {
  const fields = {
    title: "Launch",
    clientId: null,
    platform: null,
    type: "videos",
    shape: "story",
    caption: "Test",
    link: null,
    priority: "high",
    dueDate: null,
    notes: null,
    teammates: [{ userId: fixture().user.id }],
  };
  const draft = await prepare(send, "create_content_draft", fields);
  expect(draft.summary).toContain('user id = "' + fixture().user.name + '"');
  const id = await apply(send, "create_content_draft", fields);
  await apply(send, "update_content_draft", { ...fields, id, title: "New draft" });
  await apply(send, "set_my_post_status", { id, status: "in_progress" });
  await apply(send, "set_my_post_estimate", { id, estimateMinutes: 90 });
  expect(await get("content/" + id)).toMatchObject({
    title: "New draft",
    published: false,
    teammates: [{ status: "in_progress", estimateMinutes: 90 }],
  });
});
it("keeps reviewer-created forms off the client page and inquiries closed", async () => {
  const input = formBody(own.clientId);
  const id = await apply(send, "create_form_draft", input);
  await apply(send, "update_form", { ...input, id, title: "Still private" });
  expect(await get("forms/" + id)).toMatchObject({
    title: "Still private",
    status: "review",
    released: false,
  });
  const ownerUserId = (await get("inquiries/owners")).items[0].id;
  const inquiry = await apply(
    send,
    "create_inquiry_draft",
    inquiryInput({ ownerUserId, takingAnswers: false }),
  );
  expect(await get("inquiries/" + inquiry)).toMatchObject({
    status: "closed",
    takingAnswers: false,
  });
});
it("plans a personal draft, edits its activities and saves the end of day without sending", async () => {
  const reports = await staffConnection(fixture, ["reports:write"]);
  const reportId = await apply(reports, "plan_my_activity_report", {
    title: "My plan",
    reviewerIds: [],
    activities: [activity("First")],
    endOfDay: NO_ANSWERS,
  });
  const path = "activity-reports/" + reportId;
  await apply(reports, "add_report_activity", { reportId, title: "Extra", details: null });
  const [first, extra] = (await get(path)).activities;
  await apply(reports, "update_report_activity", {
    reportId,
    activityId: first.id,
    status: "done",
    outcome: "Complete",
  });
  const removal = { reportId, activityId: extra.id };
  const { summary } = await prepare(reports, "remove_report_activity", removal);
  expect(summary).toContain('report id = "My plan"');
  expect(summary).toContain('activity id = "Extra"');
  await apply(reports, "remove_report_activity", removal);
  await apply(reports, "save_end_of_day", {
    reportId,
    endOfDay: { ...NO_ANSWERS, priorities: "Launch" },
  });
  expect(await get(path)).toMatchObject({
    activities: [{ title: "First", status: "done" }],
    endOfDay: { priorities: "Launch" },
  });
});
