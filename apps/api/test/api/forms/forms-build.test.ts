import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { FormDetail } from "@cpsdesk/contracts";
import { auditEvents, clientStaff, eq, forms, users, withTenant } from "@cpsdesk/db";
import {
  asInput,
  checklist,
  formBody,
  formFixtures,
  question,
  simple,
} from "../support/form-fixtures";
import { signInAs } from "../support/people";
import { projectFixtures, type ProjectFixtures } from "../support/project-fixtures";
import { signIn, startTestApp, type TestApp } from "../support/test-app";

let testApp: TestApp;
let f: ProjectFixtures;
let use: ReturnType<typeof formFixtures>;
let director: string;
let client: string;
let reviewer: { id: string; cookie: string };
let author: { id: string; cookie: string };

beforeAll(async () => {
  testApp = await startTestApp();
  f = await projectFixtures(testApp);
  use = formFixtures(testApp, f);
  director = await signIn(testApp.app, "acme");
  client = await signInAs(testApp.app, "client");
  reviewer = await f.staff("account_manager", "Rana Reviewer");
  author = await f.staff("admin", "Adam Author");
  await use.assign(author.id, f.northwind);
}, 240_000);

afterAll(async () => {
  await f?.close();
  await testApp?.close();
});

const open = (cookie: string, id: string) => f.call(cookie, "GET", `/api/forms/${id}`);
const save = (cookie: string, form: FormDetail, overrides = {}) =>
  f.call(cookie, "PUT", `/api/forms/${form.id}`, asInput(form, overrides));
const act = (cookie: string, form: FormDetail, action: string, extra = {}) =>
  f.call(cookie, "POST", `/api/forms/${form.id}/${action}`, { version: form.version, ...extra });
const latest = async (id: string): Promise<FormDetail> => (await open(director, id)).json();

describe("building a form", () => {
  it("waits for review, unless a reviewer built it", async () => {
    expect(await use.create(author.cookie)).toMatchObject({ status: "review", released: false });
    await use.assign(reviewer.id, f.northwind);
    expect(await use.create(reviewer.cookie)).toMatchObject({
      status: "with_client",
      released: true,
    });
  });

  it("keeps sections, options and the one-answer choice, in order", async () => {
    const form = await use.create(author.cookie, {
      description: "  For next year  ",
      sections: [
        { title: "You", questions: [question({ prompt: "Name?" }), checklist(["A", "B, C"])] },
        {
          title: "Files",
          questions: [question({ type: "file", prompt: "Logo", required: false })],
        },
      ],
    });
    expect(form.description).toBe("For next year");
    expect(form.sections.map((section) => section.title)).toEqual(["You", "Files"]);
    expect(form.sections[0]!.questions[1]).toMatchObject({ options: ["A", "B, C"], single: false });
    expect(form).toMatchObject({ questionCount: 3 });
    expect(form.firstQuestions.map((q) => q.prompt)).toEqual([
      "Name?",
      "Where should it run?",
      "Logo",
    ]);
  });

  it.each([
    ["no question", { sections: simple() }],
    ["a checklist without options", { sections: simple(checklist([])) }],
    ["the same option twice", { sections: simple(checklist(["A", " A "])) }],
    ["a blank question", { sections: simple(question({ prompt: "  " })) }],
    ["a blank title", { title: "  " }],
    [
      "an untitled section among several",
      { sections: [...simple(question()), { title: "B", questions: [question()] }] },
    ],
    [
      "more than 100 questions",
      { sections: simple(...Array.from({ length: 101 }, () => question())) },
    ],
  ])("refuses %s", async (_, overrides) => {
    const body = formBody(f.northwind, overrides);
    expect((await f.call(author.cookie, "POST", "/api/forms", body)).statusCode).toBe(400);
  });

  it("only builds for clients in scope", async () => {
    const elsewhere = await f.call(author.cookie, "POST", "/api/forms", formBody(f.blueDune));
    expect(elsewhere.statusCode).toBe(404);
    const options = (await f.call(author.cookie, "GET", "/api/forms/clients")).json().items;
    expect(options).toEqual([{ id: f.northwind, name: "Northwind Trading" }]);
    const all = (await f.call(director, "GET", "/api/forms/clients")).json().items;
    expect(all.length).toBeGreaterThan(1);
  });

  it("is closed to clients and to staff without Forms", async () => {
    const outsider = await f.staff("admin", "Olga Outsider");
    await f.grant(outsider.id, "pages.forms", false);
    for (const cookie of [client, outsider.cookie]) {
      expect((await f.call(cookie, "GET", "/api/forms")).statusCode).toBe(403);
      expect((await f.call(cookie, "POST", "/api/forms", formBody(f.northwind))).statusCode).toBe(
        403,
      );
    }
    expect((await f.call(director, "GET", "/api/me/forms")).statusCode).toBe(403);
  });
});

describe("who sees a form", () => {
  it("is its author and the reviewers, and the same 404 for anyone else", async () => {
    const form = await use.create(author.cookie);
    const colleague = await f.staff("admin", "Cora Colleague");
    await use.assign(colleague.id, f.northwind);
    expect((await open(author.cookie, form.id)).statusCode).toBe(200);
    expect((await open(reviewer.cookie, form.id)).statusCode).toBe(200);
    expect((await open(colleague.cookie, form.id)).statusCode).toBe(404);
    expect((await open(author.cookie, "not-an-id")).statusCode).toBe(404);
    expect((await open(author.cookie, crypto.randomUUID())).statusCode).toBe(404);
    const ids = (await use.list(colleague.cookie)).items.map((item) => item.id);
    expect(ids).not.toContain(form.id);
  });

  it("counts and filters under the same search and client", async () => {
    const title = `Findable ${crypto.randomUUID()}`;
    const form = await use.create(author.cookie, { title });
    const page = await use.list(author.cookie, `?q=${encodeURIComponent(title)}`);
    expect(page.items.map((item) => item.id)).toEqual([form.id]);
    expect(page.counts).toEqual({
      review: 1,
      with_client: 0,
      returned: 0,
      completed: 0,
      withdrawn: 0,
    });
    expect(page.longestInReview).toMatchObject({ id: form.id, clientName: "Northwind Trading" });
    expect(page.clients).toEqual([{ id: f.northwind, name: "Northwind Trading" }]);
    const other = await use.list(author.cookie, `?q=${encodeURIComponent(title)}&status=completed`);
    expect(other.items).toEqual([]);
    expect(other.counts.review).toBe(1);
  });

  it("puts what needs review first", async () => {
    const statuses = (await use.list(director)).items.map((item) => item.status);
    const order = ["review", "with_client", "returned", "completed", "withdrawn"];
    expect(statuses).toEqual([...statuses].sort((a, b) => order.indexOf(a) - order.indexOf(b)));
  });
});

describe("reviewing", () => {
  it("releases the version that was seen, once", async () => {
    const form = await use.create(author.cookie);
    expect((await act(author.cookie, form, "approve")).statusCode).toBe(403);
    const stale = { ...form, version: form.version + 1 };
    expect((await act(reviewer.cookie, stale, "approve")).json().error.code).toBe("form_changed");
    expect((await act(reviewer.cookie, form, "approve")).statusCode).toBe(204);
    expect((await act(reviewer.cookie, form, "approve")).statusCode).toBe(409);
    expect(await latest(form.id)).toMatchObject({ status: "with_client", released: true });
  });

  it("won't approve a form that changed under the reviewer", async () => {
    const form = await use.create(author.cookie);
    expect((await save(author.cookie, form, { title: "Changed" })).statusCode).toBe(200);
    expect((await act(reviewer.cookie, form, "approve")).statusCode).toBe(409);
  });

  it("returns with a note that the next edit clears", async () => {
    const form = await use.create(author.cookie);
    expect((await act(reviewer.cookie, form, "return", { note: " " })).statusCode).toBe(400);
    expect(
      (await act(reviewer.cookie, form, "return", { note: "Ask for Friday" })).statusCode,
    ).toBe(204);
    const returned: FormDetail = (await open(author.cookie, form.id)).json();
    expect(returned).toMatchObject({ status: "returned", reviewNote: "Ask for Friday" });
    const again = (await save(author.cookie, returned)).json();
    expect(again).toMatchObject({ status: "review", reviewNote: null });
  });

  it("decides on clients outside the reviewer's team, but edits only their own", async () => {
    const other = await f.staff("account_manager", "Omar Other");
    const form = await use.create(author.cookie);
    expect(form.can).toMatchObject({ edit: true, review: false });
    const seen: FormDetail = (await open(other.cookie, form.id)).json();
    expect(seen.can).toMatchObject({ edit: false, review: true, withdraw: true });
    expect((await save(other.cookie, seen)).statusCode).toBe(403);
    expect((await act(other.cookie, seen, "approve")).statusCode).toBe(204);
  });
});

describe("editing", () => {
  it("sends an author's change back to review and hides it from the client", async () => {
    const form = await use.create(author.cookie);
    await act(reviewer.cookie, form, "approve");
    expect((await f.call(client, "GET", `/api/me/forms/${form.id}`)).statusCode).toBe(200);
    const released = await latest(form.id);
    expect((await save(author.cookie, released, { title: "New" })).json().status).toBe("review");
    expect((await f.call(client, "GET", `/api/me/forms/${form.id}`)).statusCode).toBe(404);
  });

  it("leaves a reviewer's change with the client and its waiting time alone", async () => {
    const form = await use.create(director);
    const after = (await save(director, form, { title: "Sharper" })).json();
    expect(after).toMatchObject({ status: "with_client", since: form.since, title: "Sharper" });
  });

  it("refuses a second edit made from the same version", async () => {
    const form = await use.create(author.cookie);
    expect((await save(author.cookie, form, { title: "First" })).statusCode).toBe(200);
    expect((await save(author.cookie, form, { title: "Second" })).statusCode).toBe(409);
    expect((await latest(form.id)).title).toBe("First");
  });

  it("keeps question ids, so only what changed loses its drafts", async () => {
    const form = await use.create(director, {
      sections: simple(question({ prompt: "Keep" }), checklist(["A", "B"])),
    });
    const [keep, list] = form.sections[0]!.questions;
    const answers = { [keep!.id]: "typed", [list!.id]: ["A"] };
    const draft = `/api/me/forms/${form.id}/draft`;
    expect((await f.call(client, "PUT", draft, { answers })).statusCode).toBe(204);
    const edited = simple(
      question({ id: keep!.id, prompt: "Keep, reworded" }),
      checklist(["A", "C"], { id: list!.id }),
    );
    const after: FormDetail = (await save(director, form, { sections: edited })).json();
    expect(after.sections[0]!.questions.map((q) => q.id)).toEqual([keep!.id, list!.id]);
    expect((await use.mine(client, form.id)).draft).toEqual({ [keep!.id]: "typed" });
  });

  it("won't accept a question of another form", async () => {
    const one = await use.create(director);
    const two = await use.create(director);
    const stolen = simple(question({ id: one.sections[0]!.questions[0]!.id }));
    expect((await save(director, two, { sections: stolen })).statusCode).toBe(400);
  });

  it("moves to another client only until it was first released", async () => {
    const form = await use.create(author.cookie);
    expect((await save(author.cookie, form, { clientId: f.blueDune })).statusCode).toBe(404);
    const moved = (await save(director, form, { clientId: f.blueDune })).json();
    expect(moved.client.id).toBe(f.blueDune);
    const locked = await save(director, moved, { clientId: f.northwind });
    expect(locked.json().error.code).toBe("client_locked");
  });

  it("turns a simple form into sections and back", async () => {
    const form = await use.create(director, {
      sections: simple(question({ prompt: "A" }), question({ prompt: "B" })),
    });
    const [a, b] = form.sections[0]!.questions;
    const split = [
      { title: "One", questions: [a!] },
      { title: "Two", questions: [b!] },
    ];
    const sectioned: FormDetail = (await save(director, form, { sections: split })).json();
    expect(sectioned.sections.map((s) => s.title)).toEqual(["One", "Two"]);
    const joined = (await save(director, sectioned, { sections: simple(b!, a!) })).json();
    expect(joined.sections).toEqual([{ title: null, questions: [b, a] }]);
  });
});

describe("withdrawing", () => {
  it("keeps the form, off the list unless asked for, and out of the client's reach", async () => {
    const form = await use.create(director);
    expect((await act(director, form, "withdraw")).statusCode).toBe(204);
    expect((await f.call(client, "GET", `/api/me/forms/${form.id}`)).statusCode).toBe(404);
    expect((await use.list(director)).items.map((i) => i.id)).not.toContain(form.id);
    const withdrawn = await use.list(director, "?status=withdrawn");
    expect(withdrawn.items.map((i) => i.id)).toContain(form.id);
    const after = await latest(form.id);
    expect(after.can).toEqual({
      edit: false,
      review: false,
      withdraw: false,
      sendAgain: true,
      readResponse: false,
    });
    expect((await act(director, after, "withdraw")).statusCode).toBe(409);
    expect((await save(director, after)).statusCode).toBe(409);
  });
});

describe("the record and the mail", () => {
  it("audits every step", async () => {
    const form = await use.create(author.cookie);
    await act(reviewer.cookie, form, "return", { note: "More" });
    await save(author.cookie, await latest(form.id));
    await act(reviewer.cookie, await latest(form.id), "approve");
    await act(author.cookie, await latest(form.id), "withdraw");
    const rows = await withTenant(f.owner.db, f.acmeId, (tx) =>
      tx.select().from(auditEvents).where(eq(auditEvents.targetId, form.id)),
    );
    expect(rows.map((row) => row.action).sort()).toEqual([
      "form.approved",
      "form.created",
      "form.returned",
      "form.updated",
      "form.withdrawn",
    ]);
  });

  it("tells the reviewers, then the author and the client, without questions", async () => {
    const title = "Mail check";
    const before = testApp.mail.sent.length;
    const form = await use.create(author.cookie, { title });
    await act(reviewer.cookie, form, "approve");
    await testApp.mailSettled();
    const sent = testApp.mail.sent.slice(before);
    const subjects = new Set(sent.map((mail) => mail.subject));
    expect(subjects).toEqual(
      new Set([
        `Form to review: ${title}`,
        `A form for you: ${title}`,
        `Your form was approved: ${title}`,
      ]),
    );
    expect(sent.some((mail) => mail.text.includes("What do you sell?"))).toBe(false);
    expect(new Set(sent.map((m) => `${m.to} ${m.subject}`)).size).toBe(sent.length);
  });

  it("says a released form was updated, not new", async () => {
    const form = await use.create(director, { title: "Twice" });
    const before = testApp.mail.sent.length;
    await save(director, form);
    await testApp.mailSettled();
    const subjects = testApp.mail.sent.slice(before).map((mail) => mail.subject);
    expect(new Set(subjects)).toEqual(new Set(["A form was updated: Twice"]));
  });
});

describe("when people or clients go", () => {
  it("hands a deleted colleague's forms to the Director", async () => {
    const leaver = await f.staff("admin", "Lea Leaver");
    await use.assign(leaver.id, f.northwind);
    const form = await use.create(leaver.cookie);
    await withTenant(f.owner.db, f.acmeId, (tx) => tx.delete(users).where(eq(users.id, leaver.id)));
    expect((await latest(form.id)).author.name).toBe("Acme Director");
  });

  it("stops someone who left the client's team from editing, not from seeing their own form", async () => {
    const mover = await f.staff("admin", "Mo Mover");
    await use.assign(mover.id, f.northwind);
    const form = await use.create(mover.cookie);
    await withTenant(f.owner.db, f.acmeId, (tx) =>
      tx.delete(clientStaff).where(eq(clientStaff.userId, mover.id)),
    );
    expect((await open(mover.cookie, form.id)).json().can).toMatchObject({ edit: false });
    expect((await save(mover.cookie, form)).statusCode).toBe(403);
  });

  it("deletes a client's forms with the client", async () => {
    const form = await use.create(director, { clientId: f.blueDune });
    const profile = (await f.call(director, "GET", `/api/clients/${f.blueDune}`)).json();
    const res = await f.call(director, "DELETE", `/api/clients/${f.blueDune}`, {
      confirm: "DELETE",
      ownerEmail: profile.owner.email,
    });
    expect(res.statusCode).toBeLessThan(300);
    const rows = await withTenant(f.owner.db, f.acmeId, (tx) =>
      tx.select().from(forms).where(eq(forms.id, form.id)),
    );
    expect(rows).toEqual([]);
  });
});
