import { randomUUID } from "node:crypto";
import { beforeAll, expect, it } from "vitest";
import { z } from "zod";
import {
  SHARED_SCOPES,
  TEAM_FORM_SCOPES,
  WRITE_SCOPES,
  formDetailSchema,
  teamFormDetail,
  type FormDetail,
} from "@cpsdesk/contracts";
import { DEMO_PASSWORD } from "@cpsdesk/db";
import { formBody, question, simple } from "../support/form-fixtures";
import { PDF } from "../support/library-fixtures";
import { mcpFixture } from "../support/mcp/fixture";
import { withoutAuditInsert } from "../support/mcp/audit-failure.repository";
import { apply, confirm, prepare, type Send } from "../support/mcp/changes";
import { inspectProof } from "../support/mcp/confirmations.repository";
import { discoveredTools } from "../support/mcp/discovery";
import { staffConnection } from "../support/mcp/staff-reads";
import type { MemoryObjectStore } from "../support/memory-object-store";
import { multipartFile } from "../support/multipart";
import { caller, signInAs } from "../support/people";
import { hostOf, originOf, signIn } from "../support/test-app";

const fixture = mcpFixture(false, true, true, true, true, true, true, true, false, true);
const STALE = "The record or access changed. Prepare a new summary.";
let director: Send;
let client: string;
let clientId: string;

beforeAll(async () => {
  const { portal } = fixture();
  director = await staffConnection(fixture, ["form_deletion:write"]);
  client = await signIn(portal.app, "demo", DEMO_PASSWORD, "client@acme.test");
  const companies = (await call(fixture().cookie, "GET", "/api/clients")).json().items;
  clientId = companies.find((c: { name: string }) => c.name === "Northwind Trading").id;
});

const call = (cookie: string, method: "GET" | "POST" | "PUT", url: string, body?: object) =>
  caller(fixture().portal.app, "demo")(cookie, method, url, body);

async function clientForm(cookie = fixture().cookie, type: "text" | "file" = "text") {
  const body = formBody(clientId, { sections: simple(question({ type })) });
  const reply = await call(cookie, "POST", "/api/forms", body);
  expect(reply.statusCode, reply.body).toBe(201);
  return formDetailSchema.parse(reply.json());
}

async function answer(form: FormDetail, value: object = { text: "Private sofas" }) {
  const answers = [{ questionId: form.sections[0]!.questions[0]!.id, value }];
  const reply = await call(client, "POST", `/api/me/forms/${form.id}/submit`, {
    version: form.version,
    answers,
  });
  expect(reply.statusCode, reply.body).toBe(204);
}

async function upload(form: FormDetail) {
  const { payload, contentType } = multipartFile("file", {
    name: "private.pdf",
    type: "application/pdf",
    content: PDF,
  });
  const questionId = form.sections[0]!.questions[0]!.id;
  const reply = await fixture().portal.app.inject({
    method: "POST",
    url: `/api/me/forms/${form.id}/questions/${questionId}/file`,
    payload,
    headers: {
      host: hostOf("demo"),
      origin: originOf("demo"),
      cookie: client,
      "content-type": contentType,
    },
  });
  return reply.json().id as string;
}

async function teamForm(cookie = fixture().cookie, host = "demo") {
  const reply = await caller(fixture().portal.app, host)(cookie, "POST", "/api/team-forms", {
    title: "Weekly check-in",
    description: null,
    dueDate: null,
    audience: { everyone: true, roles: [], userIds: [] },
    sections: simple(question()),
  });
  expect(reply.statusCode, reply.body).toBe(201);
  return teamFormDetail.parse(reply.json());
}

const statusOf = async (path: string) => (await call(fixture().cookie, "GET", path)).statusCode;

async function refused(send: Send, name: "delete_form" | "delete_team_form", id: string) {
  const reply = await (await send({ name, args: { id } })).json();
  expect(reply, name).toHaveProperty("result.isError", true);
  return JSON.stringify(z.object({ result: z.unknown() }).parse(reply).result);
}

it("needs its own approval, even for someone who may already change forms", async () => {
  const others = await staffConnection(fixture, [
    ...WRITE_SCOPES,
    ...SHARED_SCOPES,
    ...TEAM_FORM_SCOPES,
  ]);
  const names = (await discoveredTools(others)).map((tool) => tool.name);
  expect(names).toContain("close_team_form");
  expect(names).not.toContain("delete_form");
  expect(names).not.toContain("delete_team_form");
});

it("refuses foreign, missing and malformed IDs alike", async () => {
  const { portal } = fixture();
  const beta = await signIn(portal.app, "beta");
  const betaCall = caller(portal.app, "beta");
  const betaClient = (await betaCall(beta, "GET", "/api/clients")).json().items[0].id;
  const foreign = (await betaCall(beta, "POST", "/api/forms", formBody(betaClient))).json().id;
  const foreignTeam = (await teamForm(beta, "beta")).id;
  const refusals = new Set<string>();
  for (const id of [foreign, foreignTeam, randomUUID(), "bad"]) {
    refusals.add(await refused(director, "delete_form", id));
    refusals.add(await refused(director, "delete_team_form", id));
  }
  expect(refusals.size).toBe(1);
  expect([...refusals][0]).toContain("Not found or no longer available.");
  expect((await betaCall(beta, "GET", "/api/forms/" + foreign)).statusCode).toBe(200);
  expect((await betaCall(beta, "GET", "/api/team-forms/" + foreignTeam)).statusCode).toBe(200);
});

it("says what is lost and who answered, and starts again when an answer arrives", async () => {
  const form = await clientForm();
  const stale = await prepare(director, "delete_form", { id: form.id });
  expect(stale.summary).toContain("erased for good");
  expect(stale.summary).toContain("people who answered = 0");
  await answer(form);
  expect(await confirm(director, stale)).toMatchObject({ result: { content: [{ text: STALE }] } });

  const proof = await prepare(director, "delete_form", { id: form.id });
  for (const shown of [form.title, form.client.name, "people who answered = 1"])
    expect(proof.summary).toContain(shown);
  expect(proof.summary).not.toContain("Private sofas");
  expect(await confirm(director, proof)).toHaveProperty("result.structuredContent.id", form.id);
  expect(await confirm(director, proof)).toHaveProperty("result.structuredContent.id", form.id);
  expect(await statusOf("/api/forms/" + form.id)).toBe(404);
  const { events } = (await inspectProof(fixture().portal, proof.code))!;
  expect(events.map((event) => event.action)).toEqual(["form.deleted"]);
});

it("keeps the form and its files when the change can't be completed", async () => {
  const { portal, cookie } = fixture();
  const store = portal.store as MemoryObjectStore;
  const form = await clientForm(cookie, "file");
  await answer(form, { fileId: await upload(form) });
  const stored = () => [...store.objects.keys()].filter((key) => key.includes(form.id));
  expect(stored()).toHaveLength(1);

  const failed = await prepare(director, "delete_form", { id: form.id });
  await withoutAuditInsert(portal, () => director({ name: "confirm_change", args: failed }));
  expect(await statusOf("/api/forms/" + form.id)).toBe(200);
  expect(stored()).toHaveLength(1);

  await apply(director, "delete_form", { id: form.id });
  expect(stored()).toHaveLength(0);
});

it("deletes a team form with the current count, only for its sender or the Director", async () => {
  const { portal, cookie } = fixture();
  const colleague = await signInAs(portal.app, "admin", "demo");
  const id: string = (await call(colleague, "GET", "/api/auth/me")).json().id;
  const allow = (allowed: boolean | null) =>
    call(cookie, "PUT", "/api/settings/permissions/people/" + id, {
      changes: [{ permission: "team_forms.send", allowed }],
    });
  const form = await teamForm();
  await allow(true);
  try {
    const sender = await staffConnection(fixture, ["form_deletion:write"], colleague);
    await refused(sender, "delete_team_form", form.id);
    const own = await teamForm(colleague);
    await apply(sender, "delete_team_form", { id: own.id });
    expect(await statusOf("/api/team-forms/" + own.id)).toBe(404);
  } finally {
    await allow(null);
  }

  const stale = await prepare(director, "delete_team_form", { id: form.id });
  expect(stale.summary).toContain("people who answered = 0");
  const reply = await call(colleague, "POST", `/api/team-forms/${form.id}/submit`, {
    answers: [{ questionId: form.sections[0]!.questions[0]!.id, value: { text: "Fine" } }],
  });
  expect(reply.statusCode, reply.body).toBeLessThan(300);
  expect(await confirm(director, stale)).toMatchObject({ result: { content: [{ text: STALE }] } });
  const proof = await prepare(director, "delete_team_form", { id: form.id });
  expect(proof.summary).toContain("people who answered = 1");
  expect(proof.summary).toContain("erased for good");
  expect(await confirm(director, proof)).toHaveProperty("result.structuredContent.id", form.id);
  expect(await statusOf("/api/team-forms/" + form.id)).toBe(404);
});

it("never uses rights gained after the approval", async () => {
  const { portal, cookie } = fixture();
  const manager = await signInAs(portal.app, "admin", "demo");
  const id: string = (await call(manager, "GET", "/api/auth/me")).json().id;
  const review = (allowed: boolean | null) =>
    call(cookie, "PUT", "/api/settings/permissions/people/" + id, {
      changes: [{ permission: "forms.review", allowed }],
    });
  const form = await clientForm();
  const old = await staffConnection(fixture, ["form_deletion:write"], manager);
  await review(true);
  try {
    await refused(old, "delete_form", form.id);
    const fresh = await staffConnection(fixture, ["form_deletion:write"], manager);
    const pending = await prepare(fresh, "delete_form", { id: form.id });
    await review(null);
    expect(await confirm(fresh, pending)).toHaveProperty("result.isError", true);
    expect(await statusOf("/api/forms/" + form.id)).toBe(200);
  } finally {
    await review(null);
  }
});
