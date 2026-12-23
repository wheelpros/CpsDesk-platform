import { beforeAll, expect, it } from "vitest";
import { SHARED_SCOPES } from "@cpsdesk/contracts";
import { mcpFixture } from "../support/mcp/fixture";
import { staffConnection } from "../support/mcp/staff-reads";
import { staffRecords, type Records } from "../support/mcp/staff-records";
import { confirm, prepare, type Send } from "../support/mcp/changes";
import { allowApps } from "../support/mcp/policy";
import { inquiryInput } from "../support/inquiry-fixtures";
import { caller, signInAs } from "../support/people";
import { inspectProof } from "../support/mcp/confirmations.repository";
import { withoutAuditInsert } from "../support/mcp/audit-failure.repository";

const fixture = mcpFixture(false, true, true, true, false, true);
let foreign: Records;
let send: Send;
beforeAll(async () => {
  foreign = await staffRecords(fixture().portal, "beta");
  send = await staffConnection(fixture, [...SHARED_SCOPES]);
});

it("rejects another agency's records before preparing a shared change", async () => {
  const attendee = { kind: "client", clientAccountId: foreign.clientId };
  const meeting = {
    attendee,
    topic: "Topic",
    durationMinutes: 30,
    timeZone: "Europe/London",
    startsAt: new Date(Date.now() + 86400000).toISOString(),
  };
  const phase = {
    projectId: foreign.project,
    title: "Phase",
    link: null,
    description: "Text",
    notes: null,
    priority: "low",
    publishNow: false,
    date: null,
    time: null,
    dueDate: null,
    teammates: [],
  };
  const reportId = foreign.report;
  const verdict = { activityId: foreign.clientId, result: "approved" };
  const inputs = {
    send_message: { id: foreign.chat, body: "Text" },
    send_client_message: { id: foreign.clientChat, memberId: foreign.memberId, body: "Text" },
    send_announcement: {
      audience: "team",
      everyone: false,
      recipientIds: [foreign.reviewer],
      title: "One",
      body: "Text",
      email: false,
    },
    edit_announcement: { id: foreign.announcement, title: "One", body: "Text", eventDate: null },
    delete_announcement: { id: foreign.announcement },
    add_meeting: meeting,
    propose_meeting: meeting,
    respond_to_meeting: { id: foreign.meeting, answer: "confirm" },
    set_meeting_time: {
      id: foreign.meeting,
      mode: "direct",
      startsAt: meeting.startsAt,
      durationMinutes: 30,
      timeZone: "Europe/London",
    },
    cancel_meeting: { id: foreign.meeting },
    send_booking_request: { attendee, topic: "Test", durationMinutes: 30, windowDays: 7 },
    resend_booking_request: { id: foreign.request },
    withdraw_booking_request: { id: foreign.request },
    publish_content: { id: foreign.post, clientId: foreign.clientId, title: "Campaign" },
    create_phase: phase,
    update_phase: { ...phase, id: foreign.phase },
    ask_phase_approval: { projectId: phase.projectId, id: foreign.phase, note: null },
    withdraw_phase_approval: { projectId: phase.projectId, id: foreign.phase },
    review_form: { id: foreign.form, decision: "approve" },
    update_inquiry: { id: foreign.inquiry, ...inquiryInput({ ownerUserId: foreign.reviewer }) },
    close_activity_report: { reportId },
    review_report_activity: { reportId, verdict, note: null },
    review_activity_report: { reportId, verdicts: [verdict], note: null },
  };
  for (const [name, args] of Object.entries(inputs)) {
    const reply = await send({ name, args });
    expect(reply.status, name).toBe(200);
    expect(await reply.json(), name).toHaveProperty("result.isError", true);
  }
  for (const [name, args] of [
    ["update_my_profile", { id: foreign.reviewer, name: "A" }],
    ["update_website_address", { agencyId: foreign.clientId, websiteUrl: null }],
  ] as const)
    expect(await (await send({ name, args })).json()).not.toHaveProperty(
      "result.structuredContent",
    );
});

it("keeps the chat unchanged when audit fails, and records one private-text-free event on retry with a fresh proposal", async () => {
  const { portal, cookie } = fixture();
  const own = await staffRecords(portal, "demo");
  const args = { id: own.chat, body: "Text only in the chat" };
  const proof = await prepare(send, "send_message", args);
  await withoutAuditInsert(portal, () => confirm(send, proof));
  const read = async () =>
    (await caller(portal.app, "demo")(cookie, "GET", "/api/messages/chats/" + own.chat)).body;
  expect(await read()).not.toContain(args.body);
  const next = await prepare(send, "send_message", args);
  await confirm(send, next);
  await confirm(send, next);
  expect(await read()).toContain(args.body);
  const saved = await inspectProof(portal, next.code);
  expect(saved?.events).toEqual([
    { action: "connected_app.message_sent", requestId: expect.any(String) },
  ]);
  expect(JSON.stringify(saved)).not.toContain(args.body);
});
it("opens the first chat for a visible contact only on confirmation", async () => {
  const { portal, cookie } = fixture();
  const call = caller(portal.app, "demo");
  const colleague = await signInAs(portal.app, "account_manager", "demo");
  const recipientId = (await call(colleague, "GET", "/api/auth/me")).json().id;
  const chats = async () => (await call(cookie, "GET", "/api/messages/chats")).body;
  const fresh = await staffConnection(fixture, ["chat_sending:write"]);
  const body = "First message to a colleague";
  const before = await chats();
  const proof = await prepare(fresh, "send_message", { recipientId, body });
  expect(await chats()).toEqual(before);
  expect(await confirm(fresh, proof)).toHaveProperty("result.structuredContent.status", "applied");
  expect(await chats()).toContain(body);
});
it("withholds the next call when a person's permission or the app's scope is removed", async () => {
  const { portal, cookie } = fixture();
  const account = await signInAs(portal.app, "account_manager", "demo");
  const call = caller(portal.app, "demo");
  const id = (await call(account, "GET", "/api/auth/me")).json().id;
  const own = await staffConnection(fixture, ["meetings:write"], account);
  const email = "revoke@example.test";
  const input = {
    attendee: { kind: "guest", name: "Guest", email },
    topic: "Test",
    durationMinutes: 30,
    windowDays: 7,
  };
  const proof = await prepare(own, "send_booking_request", input);
  const set = async (allowed: boolean | null) =>
    expect(
      (
        await call(cookie, "PUT", "/api/settings/permissions/people/" + id, {
          changes: [{ permission: "calendar.use", allowed }],
        })
      ).statusCode,
    ).toBe(200);
  await set(false);
  try {
    expect(await confirm(own, proof)).not.toHaveProperty("result.structuredContent");
  } finally {
    await set(null);
  }
  const proposal = await prepare(own, "send_booking_request", input);
  await allowApps(portal);
  expect(await confirm(own, proposal)).not.toHaveProperty("result.structuredContent");
  expect(portal.mail.lastTo(email)).toBeUndefined();
});
