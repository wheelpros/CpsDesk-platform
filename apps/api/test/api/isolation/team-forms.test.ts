import { randomUUID } from "node:crypto";
import { expect, it } from "vitest";
import {
  teamFormDetail,
  teamResultsPage,
  teamAudienceOptions,
  FORM_FILE_MAX_BYTES,
} from "@cpsdesk/contracts";
import { caller, signInAs } from "../support/people";
import { hostOf, originOf } from "../support/test-app";
import { twoAgencies } from "../support/two-agencies";
import { question, checklist, simple } from "../support/form-fixtures";
import { multipartFile } from "../support/multipart";
import { PDF } from "../support/library-fixtures";

const agencies = twoAgencies();
const base = "/api/team-forms";
const input = {
  title: "Weekly check-in",
  description: null,
  dueDate: null,
  audience: { everyone: true, roles: [], userIds: [] },
  sections: simple(
    question(),
    checklist(["A", "B"], { single: true }),
    question({ type: "file", required: false }),
  ),
};
const create = async (host = "acme", body: object = input) => {
  const res = await agencies.call("POST", base, hostOf(host), body);
  expect(res.statusCode, res.body).toBe(201);
  return teamFormDetail.parse(res.json());
};

it("hides foreign, missing and malformed forms on every route, including uploads", async () => {
  const foreign = await create("beta");
  const host = hostOf("acme");
  const { call } = agencies;
  const options = async (host: string) =>
    teamAudienceOptions.parse((await call("GET", base + "/people", host)).json()).items;
  const other = (await options(hostOf("beta")))[0]!.id;
  expect(await options(host)).not.toContainEqual(expect.objectContaining({ id: other }));
  const forged = { ...input, audience: { everyone: false, roles: ["admin"], userIds: [other] } };
  expect((await call("POST", base, host, forged)).statusCode).toBe(404);
  expect(
    (await call("GET", base, host)).json().items.map((row: { id: string }) => row.id),
  ).not.toContain(foreign.id);
  for (const id of [foreign.id, randomUUID(), "bad"]) {
    const url = base + "/" + id;
    const results = await Promise.all([
      call("GET", url, host),
      call("GET", url + "/results", host),
      call("GET", url + "/export", host),
      call("GET", url + "/files/" + other, host),
      call("POST", url + "/questions/" + other + "/file", host),
      call("PUT", url + "/state", host, { closed: true }),
      call("DELETE", url, host, { answered: 0, confirm: "DELETE" }),
      call("POST", url + "/submit", host, { answers: [] }),
    ]);
    for (const res of results) expect(res.statusCode, res.body).toBe(404);
  }
});

it("freezes the union of staff and roles, sends one linked notice, and accepts exactly one concurrent answer", async () => {
  const { app } = agencies.testApp;
  const call = caller(app);
  const director = agencies.cookies.acme!;
  const admin = await signInAs(app, "admin");
  const manager = await signInAs(app, "account_manager");
  const client = await signInAs(app, "client");
  for (const person of [client, admin]) {
    expect((await call(person, "POST", base, input)).statusCode).toBe(403);
    expect((await call(person, "GET", base + "/people")).statusCode).toBe(403);
  }
  const people = teamAudienceOptions.parse(
    (await call(director, "GET", base + "/people")).json(),
  ).items;
  const admins = people.filter((p) => p.role === "admin");
  // The other seeded admin is invited and has not joined the agency yet.
  expect(admins.map((p) => p.name)).toEqual(["Lina Admin"]);
  const user = admins[0]!;
  const form = await create("acme", {
    ...input,
    audience: { everyone: false, roles: ["admin"], userIds: [user.id, user.id] },
  });
  const url = base + "/" + form.id;
  const badge = async () => (await call(admin, "GET", "/api/shell/counts")).json().teamForms;
  expect(form.canAnswer).toBe(false);
  expect((await call(manager, "GET", url)).statusCode).toBe(404);
  expect((await call(client, "GET", url)).statusCode).toBe(403);
  expect((await call(admin, "GET", url + "/results")).statusCode).toBe(404);
  expect((await call(admin, "GET", url + "/export")).statusCode).toBe(404);
  expect((await call(admin, "PUT", url + "/state", { closed: true })).statusCode).toBe(404);
  const notices = (await call(admin, "GET", "/api/notifications")).json().items;
  expect(notices.filter((n: { target: { id: string } }) => n.target.id === form.id)).toMatchObject([
    { type: "forms.team", target: { type: "team_form" } },
  ]);
  const waiting = await badge();
  expect(waiting).toBeGreaterThan(0);
  const [text, choices] = form.sections[0]!.questions;
  const submit = (values: string[]) =>
    call(admin, "POST", url + "/submit", {
      answers: [
        { questionId: text!.id, value: { text: "=private" } },
        { questionId: choices!.id, value: { choices: values } },
      ],
    });
  expect((await submit(["A", "B"])).statusCode).toBe(400);
  expect((await call(admin, "POST", url + "/submit", { answers: [] })).statusCode).toBe(400);
  const close = (closed: boolean) => call(director, "PUT", url + "/state", { closed });
  expect((await close(true)).statusCode).toBe(200);
  expect(await badge()).toBe(waiting - 1);
  expect((await submit(["A"])).statusCode).toBe(409);
  await close(false);
  const sent = await Promise.all([submit(["A"]), submit(["B"])]);
  expect(sent.map((r) => r.statusCode).sort()).toEqual([204, 409]);
  await close(true);
  await close(false);
  expect((await submit(["A"])).statusCode).toBe(409);
  expect(await badge()).toBe(waiting - 1);
  expect((await call(admin, "GET", url)).body).toContain("=private");
  const results = teamResultsPage.parse((await call(director, "GET", url + "/results")).json());
  expect(results).toMatchObject({ total: admins.length, submitted: 1 });
  expect(results.items.find((row) => row.submittedAt)!.answers).toHaveLength(2);
  const sheet = await call(director, "GET", url + "/export");
  expect(sheet.statusCode).toBe(200);
  expect(sheet.rawPayload.subarray(0, 2).toString()).toBe("PK");
  const grant = async (allowed: true | null) =>
    call(director, "PUT", "/api/settings/permissions/roles", {
      changes: [{ role: "account_manager", permission: "team_forms.responses", allowed }],
    });
  expect((await grant(true)).statusCode).toBe(200);
  try {
    expect((await call(manager, "GET", url + "/results")).body).toContain("=private");
  } finally {
    await grant(null);
  }
  expect((await call(manager, "GET", url + "/results")).statusCode).toBe(404);
});

it("sends a repeated draft once, and keeps the key to one sender and agency", async () => {
  const { app } = agencies.testApp;
  const call = caller(app);
  const admin = await signInAs(app, "admin");
  const noticesFor = async (id: string) =>
    (await call(admin, "GET", "/api/notifications"))
      .json()
      .items.filter((n: { target: { id: string } }) => n.target.id === id);
  const draft = { ...input, idempotencyKey: randomUUID() };
  const [first, second] = await Promise.all([create("acme", draft), create("acme", draft)]);
  expect(second.id).toBe(first.id);
  expect((await create("acme", draft)).id).toBe(first.id);
  expect(await noticesFor(first.id)).toHaveLength(1);
  expect((await create("beta", draft)).id).not.toBe(first.id);
  expect((await create()).id).not.toBe((await create()).id);
});

it("binds files to their uploader, form and question and keeps unfinished files private", async () => {
  const form = await create("acme", { ...input, sections: simple(question({ type: "file" })) });
  const url = base + "/" + form.id;
  const questionId = form.sections[0]!.questions[0]!.id;
  const { app } = agencies.testApp;
  const call = caller(app);
  const admin = await signInAs(app, "admin");
  const manager = await signInAs(app, "account_manager");
  const upload = (content: Buffer) => {
    const { payload, contentType } = multipartFile("file", {
      content,
      name: "a.pdf",
      type: "application/pdf",
    });
    return app.inject({
      method: "POST",
      url: url + "/questions/" + questionId + "/file",
      payload,
      headers: {
        host: hostOf("acme"),
        origin: originOf("acme"),
        cookie: admin,
        "content-type": contentType,
      },
    });
  };
  expect((await upload(Buffer.from("<html>"))).statusCode).toBe(415);
  expect((await upload(Buffer.alloc(FORM_FILE_MAX_BYTES + 1))).statusCode).toBe(413);
  const abandoned = await upload(PDF);
  expect(abandoned.statusCode).toBe(201);
  const state = (closed: boolean) =>
    call(agencies.cookies.acme!, "PUT", url + "/state", { closed });
  expect((await state(true)).statusCode).toBe(200);
  expect((await state(false)).statusCode).toBe(200);
  const stale = await call(admin, "POST", url + "/submit", {
    answers: [{ questionId, value: { fileId: abandoned.json().id } }],
  });
  expect(stale.statusCode).toBe(404);
  const file = await upload(PDF);
  expect(file.statusCode, file.body).toBe(201);
  const fileId = file.json().id;
  const download = url + "/files/" + fileId;
  const submit = (cookie: string) =>
    call(cookie, "POST", url + "/submit", { answers: [{ questionId, value: { fileId } }] });
  expect((await call(agencies.cookies.acme!, "GET", download)).statusCode).toBe(404);
  expect((await submit(manager)).statusCode).toBe(404);
  expect((await submit(admin)).statusCode).toBe(204);
  await state(true);
  expect((await call(manager, "GET", download)).statusCode).toBe(404);
  expect((await call(manager, "GET", url)).body).not.toContain(fileId);
  expect((await call(admin, "GET", download)).statusCode).toBe(302);
  expect((await call(agencies.cookies.acme!, "GET", download)).statusCode).toBe(302);
});

it("lets a delegated sender address one person and manage that form after send access ends", async () => {
  const { app } = agencies.testApp;
  const call = caller(app);
  const director = agencies.cookies.acme!;
  const sender = await signInAs(app, "admin");
  const grant = (allowed: true | null) =>
    call(director, "PUT", "/api/settings/permissions/roles", {
      changes: [{ role: "admin", permission: "team_forms.send", allowed }],
    });
  expect((await grant(true)).statusCode).toBe(200);
  let url: string;
  try {
    const { items } = teamAudienceOptions.parse(
      (await call(sender, "GET", base + "/people")).json(),
    );
    const person = items.find((p) => p.role === "account_manager")!;
    const audience = { everyone: false, userIds: [person.id], roles: [] };
    const send = (n: number) =>
      call(sender, "POST", base, {
        ...input,
        audience,
        sections: simple(
          ...Array.from({ length: n }, (_, i) => question({ prompt: "Question " + i })),
        ),
      });
    expect((await send(101)).statusCode).toBe(400);
    const response = await send(100);
    expect(response.statusCode).toBe(201);
    const form = teamFormDetail.parse(response.json());
    expect(form).toMatchObject({ canManage: true, canReadAll: true, canAnswer: false });
    url = base + "/" + form.id;
    const results = teamResultsPage.parse((await call(sender, "GET", url + "/results")).json());
    expect(results).toMatchObject({ total: 1, submitted: 0, items: [{ userId: person.id }] });
  } finally {
    await grant(null);
  }
  expect((await call(sender, "POST", base, input)).statusCode).toBe(403);
  expect((await call(sender, "GET", url + "/results")).statusCode).toBe(200);
  expect((await call(sender, "PUT", url + "/state", { closed: true })).statusCode).toBe(200);
  expect((await call(director, "PUT", url + "/state", { closed: false })).statusCode).toBe(200);
});
