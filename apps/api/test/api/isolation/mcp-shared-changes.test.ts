import { changeAreas, clientChangeAreas } from "@cpsdesk/contracts";
import { beforeAll, beforeEach, expect, it } from "vitest";
import { z } from "zod";
import {
  IMAGE_SCOPES,
  READ_SCOPES,
  adminAreas,
  SHARED_SCOPES,
  WRITE_SCOPES,
  changeNames,
  coreReadAreas,
  isPageTool,
  staffReadAreas,
  teamFormAreas,
} from "@cpsdesk/contracts";
import { OAuthRedis, oauthKey } from "../../../src/modules/oauth/provider/oauth-redis";
import { mcpFixture } from "../support/mcp/fixture";
import { staffConnection } from "../support/mcp/staff-reads";
import { staffRecords, type Records } from "../support/mcp/staff-records";
import { apply, confirm, prepare, type Send } from "../support/mcp/changes";
import { agencyIdOf, caller, signInAs } from "../support/people";
import { formBody } from "../support/form-fixtures";
import { inquiryInput } from "../support/inquiry-fixtures";
import { NO_ANSWERS, activity } from "../reports/reports-testbed";
const fixture = mcpFixture(false, true, true, true, true, true);
let own: Records;
let send: Send;
beforeAll(async () => {
  own = await staffRecords(fixture().portal, "demo");
  send = await staffConnection(fixture, [
    ...READ_SCOPES,
    ...WRITE_SCOPES,
    ...SHARED_SCOPES,
    ...IMAGE_SCOPES,
  ]);
});
// The whole file runs as one person, whose calls a minute are limited.
beforeEach(async () => {
  const { portal, user } = fixture();
  const agencyId = await agencyIdOf(portal.app, "demo");
  await portal.app.get(OAuthRedis).client.del(oauthKey(agencyId, "staff-budget", user.id));
});
async function get(path: string) {
  const { portal, cookie } = fixture();
  const response = await caller(portal.app, "demo")(cookie, "GET", "/api/" + path);
  expect(response.statusCode, path).toBe(200);
  return response.json();
}

it("discovers all 96 tools, image links included, across bounded pages with no gaps or duplicates", async () => {
  const names: string[] = [];
  let cursor: string | undefined;
  for (let i = 0; i < 5; i++) {
    const response = await send({ method: "tools/list", params: { cursor } });
    const body = await response.text();
    expect(Buffer.byteLength(body)).toBeLessThanOrEqual(65536);
    const { result } = z
      .object({
        result: z.object({
          tools: z.array(z.object({ name: z.string() })),
          nextCursor: z.string().optional(),
        }),
      })
      .parse(JSON.parse(body));
    names.push(...result.tools.map((t) => t.name));
    cursor = result.nextCursor;
    if (!cursor) break;
  }
  expect(cursor).toBeUndefined();
  expect(names.length).toBe(96);
  expect(names.sort()).toEqual(
    [
      "whoami",
      ...Object.keys({ ...coreReadAreas, ...staffReadAreas }),
      ...changeNames.filter(
        (name) =>
          !(name in adminAreas) &&
          !(name in teamFormAreas) &&
          !isPageTool(name) &&
          changeAreas[name] !== "form_deletion:write" &&
          !(name in clientChangeAreas),
      ),
      "confirm_change",
    ].sort(),
  );
});

it("never widens an existing personal approval to a shared change", async () => {
  const personal = await staffConnection(fixture, [...WRITE_SCOPES]);
  const tools = await (await personal({ method: "tools/list" })).text();
  for (const name of [
    "send_message",
    "send_client_message",
    "publish_content",
    "review_form",
    "close_activity_report",
  ])
    expect(tools).not.toContain('"' + name + '"');
  expect(
    await (await personal({ name: "send_message", args: { id: own.chat, body: "hello" } })).json(),
  ).not.toHaveProperty("result.structuredContent");
});

it("sends text only to the selected type of chat and a targeted staff announcement", async () => {
  const body = "Confirmed text";
  const wrong = await send({
    name: "send_client_message",
    args: { id: own.clientChat, memberId: crypto.randomUUID(), body },
  });
  expect(await wrong.json()).toMatchObject({ result: { isError: true } });
  expect(
    await (await send({ name: "send_message", args: { id: own.clientChat, body } })).json(),
  ).toHaveProperty("result.isError", true);
  const reviewer = (await get("activity-reports/" + own.report)).reviewers[0].name;
  const client = (await get("clients/" + own.clientId)).name;
  for (const [name, args, recipient] of [
    ["send_message", { id: own.chat }, reviewer],
    ["send_message", { recipientId: own.reviewer }, reviewer],
    ["send_client_message", { memberId: own.memberId, id: own.clientChat }, client],
    ["send_client_message", { memberId: own.memberId, recipientId: own.clientId }, client],
  ] as const)
    expect((await prepare(send, name, { ...args, body })).summary).toContain(
      'id = "' + recipient + '" (',
    );
  await apply(send, "send_message", { id: own.chat, body });
  await apply(send, "send_client_message", { memberId: own.memberId, id: own.clientChat, body });
  await apply(send, "send_announcement", {
    audience: "team",
    everyone: false,
    recipientIds: [own.reviewer],
    title: "Reminder",
    body,
    email: false,
  });
});
it("corrects, then deletes a sent announcement, naming it and what is lost", async () => {
  const send = await staffConnection(fixture, ["announcements:write"]);
  const id = await apply(send, "send_announcement", {
    audience: "team",
    everyone: false,
    recipientIds: [own.reviewer],
    title: "Closing early",
    body: "Text",
    email: false,
  });
  const sent = async () =>
    (await get("announcements/sent")).items.find((item: { id: string }) => item.id === id);
  const text = { title: "Closing at noon", body: "On Thursday.", eventDate: null };
  const { summary } = await prepare(send, "edit_announcement", { id, ...text });
  expect(summary).toContain('id = "Closing early" (');
  await apply(send, "edit_announcement", { id, ...text });
  expect(await sent()).toMatchObject({ ...text, recipients: 1, editedAt: expect.any(String) });

  const everyone = { everyone: true, recipientIds: [] };
  const wider = await prepare(send, "edit_announcement", { id, ...text, recipients: everyone });
  expect(wider.summary).toContain("people removed = 0");
  expect(wider.summary).toMatch(/people added = [1-9]/);
  expect(await confirm(send, wider)).toHaveProperty("result.structuredContent.id", id);
  const only = { everyone: false, recipientIds: [own.reviewer] };
  const { summary: narrower } = await prepare(send, "edit_announcement", {
    id,
    ...text,
    recipients: only,
  });
  expect(narrower).toMatch(/people removed = [1-9]/);
  expect(narrower).toContain("people added = 0");
  await apply(send, "edit_announcement", { id, ...text, recipients: only });
  expect(await sent()).toMatchObject({ recipients: 1 });

  const stale = await prepare(send, "delete_announcement", { id });
  expect(stale.summary).toContain('id = "Closing at noon" (');
  expect(stale.summary).toContain("recipients = 1");
  await apply(send, "edit_announcement", { id, ...text, body: "On Friday." });
  expect(await confirm(send, stale)).toHaveProperty("result.isError", true);
  await apply(send, "delete_announcement", { id });
  expect(await sent()).toBeUndefined();
});
it("checks the intended audience, then publishes the existing draft and keeps its content", async () => {
  const input = { id: own.post, clientId: own.clientId, title: "Campaign" };
  expect(
    await (await send({ name: "publish_content", args: { ...input, clientId: null } })).json(),
  ).toHaveProperty("result.isError", true);
  await apply(send, "publish_content", input);
  expect(await get("content/" + own.post)).toMatchObject({
    published: true,
    title: input.title,
    client: { id: own.clientId },
  });
});
it("creates and edits a phase with the normal project team rules", async () => {
  const fields = {
    projectId: own.project,
    title: "Phase",
    date: null,
    time: null,
    link: null,
    dueDate: null,
    notes: null,
    description: "Work",
    priority: "low",
    publishNow: false,
    teammates: [{ userId: fixture().user.id }],
  };
  const id = await apply(send, "create_phase", fields);
  await apply(send, "update_phase", { ...fields, id, title: "Changed", publishNow: true });
  expect(await get("projects/" + own.project + "/phases/" + id)).toMatchObject({
    title: "Changed",
  });
});
it("sends a phase to the client for approval, naming who is asked, and takes it back", async () => {
  const phases = await staffConnection(fixture, ["phases:write"]);
  const target = { projectId: own.project, id: own.phase };
  const ask = { ...target, note: "Ready?", memberId: null };
  expect((await prepare(phases, "ask_phase_approval", ask)).summary).toContain("asked");
  await apply(phases, "ask_phase_approval", ask);
  const path = "projects/" + own.project + "/phases/" + own.phase;
  const asked = await get(path);
  expect(asked).toMatchObject({ approval: "pending", rounds: [{ note: "Ready?" }] });
  expect(asked.waitingFor).toBeTruthy();
  await apply(phases, "withdraw_phase_approval", target);
  expect(await get(path)).toMatchObject({ approval: null, waitingFor: null });
});
it("releases an approved form and opens an inquiry for answers", async () => {
  const id = await apply(send, "create_form_draft", formBody(own.clientId));
  const review = await prepare(send, "review_form", { id, decision: "approve" });
  const form = await get("forms/" + id);
  expect(review.summary).toContain('id = "' + form.title + '" (');
  expect(review.summary).toContain('client = "' + form.client.name + '"');
  await apply(send, "review_form", { id, decision: "approve" });
  expect(await get("forms/" + id)).toMatchObject({ released: true });
  const ownerUserId = (await get("inquiries/owners")).items[0].id;
  const fields = inquiryInput({ ownerUserId, takingAnswers: false });
  const inquiry = await apply(send, "create_inquiry_draft", fields);
  await apply(send, "update_inquiry", { ...fields, id: inquiry, takingAnswers: true });
  expect(await get("inquiries/" + inquiry)).toMatchObject({ takingAnswers: true });
});
it("submits reports, prevents self-review and requires one explicit verdict per activity", async () => {
  const reports = await staffConnection(fixture, [
    "report_submission:write",
    "report_reviews:write",
    "reports:write",
  ]);
  const staff = await signInAs(fixture().portal.app, "super_admin", "demo");
  const reviewer = await staffConnection(fixture, ["report_reviews:write"], staff);
  const reportId = own.report;
  await apply(reports, "close_activity_report", { reportId });
  const verdict = {
    activityId: (await get("activity-reports/" + reportId)).activities[0].id,
    result: "approved",
  };
  const args = { reportId, verdict, note: null };
  expect(await (await reports({ name: "review_report_activity", args })).json()).toHaveProperty(
    "result.isError",
    true,
  );
  const { summary } = await prepare(reviewer, "review_report_activity", args);
  expect(summary).toContain('report id = "Report" (');
  expect(summary).toContain('activity id = "Renewals" (');
  expect(summary).toContain('author = "' + fixture().user.name + '"');
  await apply(reviewer, "review_report_activity", args);
  expect(await get("activity-reports/" + reportId)).toMatchObject({ stage: "reviewed" });
  const second = await apply(reports, "plan_my_activity_report", {
    title: "Two activities",
    reviewerIds: [own.reviewer],
    activities: [activity("A"), activity("B")],
    endOfDay: NO_ANSWERS,
  });
  await apply(reports, "close_activity_report", { reportId: second });
  const verdicts = (await get("activity-reports/" + second)).activities.map(
    ({ id }: { id: string }) => ({ activityId: id, result: "changes", feedback: "More detail" }),
  );
  expect(
    await (
      await reviewer({
        name: "review_report_activity",
        args: { reportId: second, verdict: verdicts[0], note: null },
      })
    ).json(),
  ).toHaveProperty("result.isError", true);
  await apply(reviewer, "review_activity_report", { reportId: second, verdicts, note: null });
  expect(await get("activity-reports/" + second)).toMatchObject({ stage: "changes" });
});
it("limits profile and company changes to the approved fields and rejects stale summaries", async () => {
  const account = await staffConnection(fixture, [...SHARED_SCOPES]);
  const before = await get("settings/company");
  const proof = await prepare(account, "update_website_address", {
    websiteUrl: "https://old.example.test",
  });
  await apply(account, "update_website_address", { websiteUrl: "https://site.example.test" });
  expect(await confirm(account, proof)).not.toHaveProperty("result.structuredContent");
  expect(await get("settings/company")).toEqual({
    ...before,
    websiteUrl: "https://site.example.test",
  });
  const profile = await get("me/profile");
  const fields = { name: "New name" };
  expect(
    await (
      await account({ name: "update_my_profile", args: { ...fields, email: "new@example.test" } })
    ).json(),
  ).not.toHaveProperty("result.structuredContent");
  await apply(account, "update_my_profile", fields);
  expect(await get("me/profile")).toEqual({ ...profile, ...fields });
});
