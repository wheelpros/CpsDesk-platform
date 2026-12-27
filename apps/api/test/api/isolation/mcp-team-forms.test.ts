import { randomUUID } from "node:crypto";
import { beforeAll, expect, it } from "vitest";
import {
  PAGE_SCOPES,
  STAFF_ACCESS,
  TEAM_FORM_SCOPES,
  clientChangeAreas,
  clientReadAreas,
  changeNames,
  isPageTool,
  readNames,
  teamFormDetail,
  teamFormOutput,
  type AccessScope,
} from "@cpsdesk/contracts";
import { z } from "zod";
import { mcpFixture } from "../support/mcp/fixture";
import { staffConnection } from "../support/mcp/staff-reads";
import { apply, confirm, prepare, type Send } from "../support/mcp/changes";
import { inspectProof } from "../support/mcp/confirmations.repository";
import { withoutAuditInsert } from "../support/mcp/audit-failure.repository";
import { checklist, question, simple } from "../support/form-fixtures";
import { caller, signInAs } from "../support/people";
import { signIn } from "../support/test-app";

const fixture = mcpFixture(false, true, true, true, true, true, true, true, false, true);
const everyone = { everyone: true, roles: [], userIds: [] };
const input = {
  title: "Weekly check-in",
  description: null,
  dueDate: null,
  audience: everyone,
  sections: simple(question({ prompt: "What worked?" }), checklist(["A", "B"], { single: true })),
};
let director: Send;
let admin: Send;
let adminCookie: string;
let adminId: string;

beforeAll(async () => {
  const { portal } = fixture();
  director = await staffConnection(fixture, [...TEAM_FORM_SCOPES]);
  adminCookie = await signInAs(portal.app, "admin", "demo");
  adminId = (await portalCall(adminCookie, "GET", "/api/auth/me")).json().id;
  admin = await staffConnection(
    fixture,
    ["team_forms:read", "team_form_answers:write"],
    adminCookie,
  );
});

function portalCall(cookie: string, method: "GET" | "POST" | "PUT", url: string, body?: object) {
  return caller(fixture().portal.app, "demo")(cookie, method, url, body);
}
async function sendForm(body: object = input, host = "demo", cookie = fixture().cookie) {
  const { portal } = fixture();
  const reply = await caller(portal.app, host)(cookie, "POST", "/api/team-forms", body);
  expect(reply.statusCode, reply.body).toBe(201);
  return teamFormDetail.parse(reply.json());
}
async function open(send: Send, args: object) {
  const body = await (await send({ name: "get_team_form", args })).json();
  return z
    .object({
      result: z.object({ structuredContent: z.object({ untrusted_content: teamFormOutput }) }),
    })
    .parse(body).result.structuredContent.untrusted_content;
}
async function refused(send: Send, name: string, args: object) {
  const reply = await (await send({ name, args })).json();
  expect(reply, name).toHaveProperty("result.isError", true);
  return JSON.stringify(reply);
}
const answersTo = (form: z.infer<typeof teamFormDetail>, text = "The launch") => {
  const [first, second] = form.sections[0]!.questions;
  return [
    { questionId: first!.id!, value: { text } },
    { questionId: second!.id!, value: { choices: ["A"] } },
  ];
};

it("discovers every released tool within the size budget, and the two prompts", async () => {
  const pages: readonly AccessScope[] = PAGE_SCOPES;
  const all = await staffConnection(
    fixture,
    STAFF_ACCESS.filter((scope) => !pages.includes(scope)),
  );
  const names: string[] = [];
  let cursor: string | undefined;
  for (let page = 0; page < 8; page++) {
    const body = await (await all({ method: "tools/list", params: { cursor } })).text();
    expect(Buffer.byteLength(body)).toBeLessThanOrEqual(65536);
    const { result } = z
      .object({
        result: z.object({
          tools: z.array(z.object({ name: z.string() })),
          nextCursor: z.string().optional(),
        }),
      })
      .parse(JSON.parse(body));
    names.push(...result.tools.map((tool) => tool.name));
    cursor = result.nextCursor;
    if (!cursor) break;
  }
  expect(cursor).toBeUndefined();
  expect(names).toHaveLength(110);
  expect(names.sort()).toEqual(
    [
      "whoami",
      ...readNames.filter((name) => !(name in clientReadAreas) && !isPageTool(name)),
      ...changeNames.filter((name) => !(name in clientChangeAreas) && !isPageTool(name)),
      "confirm_change",
    ].sort(),
  );
  const prompts = await (await admin({ method: "prompts/list" })).text();
  expect(prompts).toContain("fill_in_team_form");
  expect(prompts).toContain("team_form_answers");
});

it("refuses foreign, missing and malformed form, person and recipient IDs alike", async () => {
  const { portal } = fixture();
  const beta = await signIn(portal.app, "beta");
  const foreign = await sendForm(input, "beta", beta);
  const stranger = (await caller(portal.app, "beta")(beta, "GET", "/api/auth/me")).json().id;
  const own = await sendForm();
  const refusals = new Set<string>();
  for (const id of [foreign.id, randomUUID(), "bad"]) {
    refusals.add(await refused(director, "get_team_form", { id }));
    refusals.add(await refused(director, "get_team_form", { id: own.id, personId: id }));
  }
  refusals.add(await refused(director, "get_team_form", { id: own.id, personId: stranger }));
  expect(refusals.size).toBe(1);
  for (const id of [foreign.id, randomUUID(), "bad"]) {
    expect(await refused(director, "close_team_form", { id, closed: true })).toContain("Not found");
    expect(await refused(admin, "answer_team_form", { id, answers: [] })).toContain("Not found");
  }
  const audience = { everyone: false, roles: [], userIds: [stranger] };
  expect(await refused(director, "send_team_form", { ...input, audience })).toContain("Not found");
  expect(await (await director({ name: "list_team_forms", args: {} })).text()).not.toContain(
    foreign.id,
  );
});

it("sends once after confirmation, naming who receives it", async () => {
  const title = "Retro " + randomUUID();
  const audience = { everyone: false, roles: [], userIds: [adminId] };
  const proof = await prepare(director, "send_team_form", { ...input, title, audience });
  expect(proof.summary).toContain("recipient count = 1");
  expect(proof.summary).toContain(`("${adminId}")`);
  const list = async () =>
    (await portalCall(adminCookie, "GET", "/api/team-forms?search=" + title)).json().items;
  expect(await list()).toEqual([]);
  expect(await confirm(director, proof)).toHaveProperty("result.structuredContent.tool");
  expect(await confirm(director, proof)).toHaveProperty("result.structuredContent.tool");
  expect(await list()).toMatchObject([{ title, canAnswer: true }]);
  const notices = (await portalCall(adminCookie, "GET", "/api/notifications")).json().items;
  const [{ id }] = await list();
  expect(notices.filter((n: { target: { id: string } }) => n.target.id === id)).toHaveLength(1);
  const { events } = (await inspectProof(fixture().portal, proof.code))!;
  expect(events.map((event) => event.action)).toEqual(["team_form.sent"]);
  const unapproved = await admin({ name: "send_team_form", args: { ...input, title } });
  expect(await unapproved.json()).not.toHaveProperty("result.structuredContent");
});

it("shows each question beside its answer, then accepts the answers once", async () => {
  const form = await sendForm();
  const args = { id: form.id, answers: answersTo(form) };
  const [text, choice] = args.answers;
  await refused(admin, "answer_team_form", { id: form.id, answers: [text] });
  await refused(admin, "answer_team_form", {
    id: form.id,
    answers: [text, { ...choice, value: { choices: ["C"] } }],
  });
  await refused(director, "answer_team_form", args);
  const proof = await prepare(admin, "answer_team_form", args);
  expect(proof.summary).toContain(`question id = "What worked?" ("${text!.questionId}")`);
  expect(proof.summary).toContain('text = "The launch"');
  const second = await prepare(admin, "answer_team_form", args);
  await withoutAuditInsert(fixture().portal, () => admin({ name: "confirm_change", args: proof }));
  expect((await open(admin, { id: form.id })).answered).toBe(false);
  expect(await confirm(admin, second)).toHaveProperty("result.structuredContent.id", form.id);
  await refused(admin, "answer_team_form", args);

  const mine = await open(admin, { id: form.id });
  expect(mine).toMatchObject({ answered: true, canReadAll: false, people: null });
  expect(mine.answers).toContainEqual({
    ...text,
    value: undefined,
    text: "The launch",
    choices: null,
    hasFile: false,
  });
  await refused(admin, "get_team_form", { id: form.id, personId: adminId });
  const all = await open(director, { id: form.id });
  expect(all.people).toMatchObject({ submitted: 1 });
  expect(all.people!.items.find((p) => p.userId === adminId)!.submittedAt).not.toBeNull();
  expect((await open(director, { id: form.id, personId: adminId })).answers).toHaveLength(2);
  const waiting = all.people!.items.find((person) => !person.submittedAt);
  if (waiting)
    expect((await open(director, { id: form.id, personId: waiting.userId })).answers).toBeNull();
});

it("leaves a form with a required file to the portal", async () => {
  const form = await sendForm({ ...input, sections: simple(question({ type: "file" })) });
  await refused(admin, "answer_team_form", { id: form.id, answers: [] });
});

it("closes and reopens only for the sender or Director, with the current count", async () => {
  const form = await sendForm();
  const stale = await prepare(director, "close_team_form", { id: form.id, closed: true });
  expect(stale.summary).toContain('status = "open"');
  expect(stale.summary).toContain("answered = 0");
  await apply(admin, "answer_team_form", { id: form.id, answers: answersTo(form) });
  expect(await confirm(director, stale)).toMatchObject({
    result: { content: [{ text: "The record or access changed. Prepare a new summary." }] },
  });
  await apply(director, "close_team_form", { id: form.id, closed: true });
  expect((await open(director, { id: form.id })).closed).toBe(true);
  await refused(director, "close_team_form", { id: form.id, closed: true });
  await apply(director, "close_team_form", { id: form.id, closed: false });
  expect((await open(director, { id: form.id })).closed).toBe(false);
});

it("never widens an approval, and follows a lost permission at once", async () => {
  const { cookie } = fixture();
  const grant = async (permission: string, allowed: boolean | null) => {
    const changes = [{ permission, allowed }];
    const url = "/api/settings/permissions/people/" + adminId;
    expect((await portalCall(cookie, "PUT", url, { changes })).statusCode).toBe(200);
  };
  const form = await sendForm();
  await grant("team_forms.responses", true);
  await grant("team_forms.send", true);
  try {
    expect(await open(admin, { id: form.id })).toMatchObject({ canReadAll: false, people: null });
    expect(await (await admin({ method: "tools/list" })).text()).not.toContain("send_team_form");
    const fresh = await staffConnection(fixture, [...TEAM_FORM_SCOPES], adminCookie);
    expect(await open(fresh, { id: form.id })).toMatchObject({ canReadAll: true });
    await refused(fresh, "close_team_form", { id: form.id, closed: true });
    const proof = await prepare(fresh, "send_team_form", { ...input, title: "Never sent" });
    await grant("team_forms.send", null);
    await grant("team_forms.responses", null);
    expect(await confirm(fresh, proof)).toHaveProperty("result.isError", true);
    expect(await open(fresh, { id: form.id })).toMatchObject({ canReadAll: false, people: null });
  } finally {
    await grant("team_forms.send", null);
    await grant("team_forms.responses", null);
  }
});
