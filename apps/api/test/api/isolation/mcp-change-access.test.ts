import { expect, it, beforeAll } from "vitest";
import { WRITE_SCOPES, personalAreas } from "@cpsdesk/contracts";
import { mcpFixture } from "../support/mcp/fixture";
import { staffConnection } from "../support/mcp/staff-reads";
import { staffRecords, type Records } from "../support/mcp/staff-records";
import { prepare, confirm } from "../support/mcp/changes";
import { caller, signInAs } from "../support/people";
import { formBody } from "../support/form-fixtures";
import { inquiryInput } from "../support/inquiry-fixtures";
import { NO_ANSWERS } from "../reports/reports-testbed";

const fixture = mcpFixture(false, true, true, true);
let foreign: Records;
beforeAll(async () => {
  foreign = await staffRecords(fixture().portal, "beta");
});

it("refuses other agencies' targets across every change area", async () => {
  const send = await staffConnection(fixture, [...WRITE_SCOPES]);
  const id = foreign.clientId;
  const reportId = foreign.report;
  const post = {
    clientId: id,
    title: "Draft",
    platform: null,
    type: "videos",
    shape: "story",
    caption: "Test",
    link: null,
    priority: "high",
    dueDate: null,
    notes: null,
    teammates: [],
  };
  const inputs: Record<keyof typeof personalAreas, object> = {
    mark_notifications_read: { id },
    mark_chat_read: { id: foreign.chat, seq: 1 },
    mark_client_chat_read: { id: foreign.clientChat, seq: 1 },
    save_my_client_note: { id, body: "Do not save" },
    set_my_phase_status: { projectId: foreign.project, id: foreign.phase, status: "todo" },
    set_my_phase_estimate: {
      projectId: foreign.project,
      id: foreign.phase,
      estimateMinutes: 30,
    },
    set_my_post_status: { id: foreign.post, status: "in_progress" },
    set_my_post_estimate: { id: foreign.post, estimateMinutes: 30 },
    create_content_draft: post,
    update_content_draft: { ...post, id: foreign.post },
    create_form_draft: formBody(id),
    update_form: { ...formBody(id), id: foreign.form },
    create_inquiry_draft: inquiryInput({ ownerUserId: foreign.reviewer, takingAnswers: false }),
    plan_my_activity_report: {
      title: "Report",
      reviewerIds: [foreign.reviewer],
      activities: [],
      endOfDay: NO_ANSWERS,
    },
    update_report_activity: { reportId, activityId: id, status: "done", outcome: null },
    remove_report_activity: { reportId, activityId: id },
    add_report_activity: { reportId, title: "Task", details: null },
    save_end_of_day: { reportId, endOfDay: NO_ANSWERS },
  };
  for (const [name, args] of Object.entries(inputs)) {
    const response = await send({ name, args });
    expect(response.status).toBe(200);
    expect(await response.json(), name).toHaveProperty("result.isError", true);
  }
  for (const [name, args] of [
    ["mark_notifications_read", { all: true, agencyId: id }],
    ["create_content_draft", { ...post, clientId: null, publishNow: true }],
    ["mark_notifications_read", {}],
  ] as const) {
    expect(await (await send({ name, args })).json()).not.toHaveProperty(
      "result.structuredContent",
    );
  }
});

it("keeps write tools and confirmation off read approvals and immediate-only grants", async () => {
  for (const scope of ["projects:read", "messages:write"] as const) {
    const send = await staffConnection(fixture, [scope]);
    const response = await send({ method: "tools/list" });
    const text = await response.text();
    expect(response.status).toBe(200);
    expect(text).not.toContain("confirm_change");
    expect(text).not.toContain("set_my_phase_status");
    expect(text.includes("mark_chat_read")).toBe(scope === "messages:write");
    expect(
      await (await send({ name: "mark_notifications_read", args: { all: true } })).json(),
    ).not.toHaveProperty("result.structuredContent");
  }
});

it("rechecks the staff member's page permission between summary and confirmation", async () => {
  const { portal, cookie } = fixture();
  const call = caller(portal.app, "demo");
  const staff = await signInAs(portal.app, "account_manager", "demo");
  const user = (await call(staff, "GET", "/api/auth/me")).json();
  const client = (await call(staff, "GET", "/api/forms/clients")).json().items[0];
  const send = await staffConnection(fixture, ["forms:write"], staff);
  const proof = await prepare(send, "create_form_draft", formBody(client.id));
  const set = async (allowed: boolean | null) => {
    const response = await call(cookie, "PUT", "/api/settings/permissions/people/" + user.id, {
      changes: [{ permission: "pages.forms", allowed }],
    });
    expect(response.statusCode).toBe(200);
  };
  await set(false);
  try {
    expect(await confirm(send, proof)).not.toHaveProperty("result.structuredContent");
    expect(
      await (await send({ name: "create_form_draft", args: formBody(client.id) })).json(),
    ).not.toHaveProperty("result.structuredContent");
  } finally {
    await set(null);
  }
});
