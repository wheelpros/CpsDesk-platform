import { describe, expect, it } from "vitest";
import type { FormDetail } from "@cpsdesk/contracts";
import { checklist, formBody, question, simple } from "../support/form-fixtures";
import { reviewFixture } from "./review-fixture";

const fixture = reviewFixture();

describe("building a form", () => {
  it("waits for review, unless a reviewer built it", async () => {
    const { use, reviewer, author } = fixture();
    expect(await use.create(author.cookie)).toMatchObject({ status: "review", released: false });
    expect(await use.create(reviewer.cookie)).toMatchObject({
      status: "with_client",
      released: true,
    });
  });

  it("keeps sections, options and the one-answer choice, in order", async () => {
    const { use, author } = fixture();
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
    const { f, author } = fixture();
    const body = formBody(f.northwind, overrides);
    expect((await f.call(author.cookie, "POST", "/api/forms", body)).statusCode).toBe(400);
  });

  it("only builds for clients in scope", async () => {
    const { f, director, author } = fixture();
    const elsewhere = await f.call(author.cookie, "POST", "/api/forms", formBody(f.blueDune));
    expect(elsewhere.statusCode).toBe(404);
    const options = (await f.call(author.cookie, "GET", "/api/forms/clients")).json().items;
    expect(options).toEqual([{ id: f.northwind, name: "Northwind Trading" }]);
    const all = (await f.call(director, "GET", "/api/forms/clients")).json().items;
    expect(all.map((account: { id: string }) => account.id)).toEqual(
      expect.arrayContaining([f.northwind, f.blueDune]),
    );
  });

  it("is closed to clients and to staff without Forms", async () => {
    const { f, director, client } = fixture();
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
    const { f, use, reviewer, author, open } = fixture();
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
    const { f, use } = fixture();
    const author = await f.staff("admin", "Fiona Filter");
    await use.assign(author.id, f.northwind);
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
    const { use, director, author, reviewer, act, client } = fixture();
    const title = `Order ${crypto.randomUUID()}`;
    const done = await use.create(director, { title });
    const answer = { questionId: done.sections[0]!.questions[0]!.id, value: { text: "Done" } };
    expect((await use.submit(client, done, [answer])).statusCode).toBe(204);
    const returned = await use.create(author.cookie, { title });
    expect((await act(reviewer.cookie, returned, "return", { note: "More" })).statusCode).toBe(204);
    await use.create(director, { title });
    await use.create(author.cookie, { title });
    const statuses = (await use.list(director, `?q=${encodeURIComponent(title)}`)).items.map(
      (item) => item.status,
    );
    expect(statuses).toEqual(["review", "with_client", "returned", "completed"]);
  });
});

describe("reviewing", () => {
  it("releases the version that was seen, once", async () => {
    const { use, reviewer, author, act, latest } = fixture();
    const form = await use.create(author.cookie);
    expect((await act(author.cookie, form, "approve")).statusCode).toBe(403);
    const stale = { ...form, version: form.version + 1 };
    expect((await act(reviewer.cookie, stale, "approve")).json().error.code).toBe("form_changed");
    expect((await act(reviewer.cookie, form, "approve")).statusCode).toBe(204);
    expect((await act(reviewer.cookie, form, "approve")).statusCode).toBe(409);
    expect(await latest(form.id)).toMatchObject({ status: "with_client", released: true });
  });

  it("won't approve a form that changed under the reviewer", async () => {
    const { use, reviewer, author, save, act } = fixture();
    const form = await use.create(author.cookie);
    expect((await save(author.cookie, form, { title: "Changed" })).statusCode).toBe(200);
    expect((await act(reviewer.cookie, form, "approve")).statusCode).toBe(409);
  });

  it("returns with a note that the next edit clears", async () => {
    const { use, reviewer, author, save, act } = fixture();
    const form = await use.create(author.cookie);
    expect((await act(reviewer.cookie, form, "return", { note: " " })).statusCode).toBe(400);
    expect(
      (await act(reviewer.cookie, form, "return", { note: "Ask for Friday" })).statusCode,
    ).toBe(204);
    const returned = await use.detail(author.cookie, form.id);
    expect(returned).toMatchObject({ status: "returned", reviewNote: "Ask for Friday" });
    const again = (await save(author.cookie, returned)).json();
    expect(again).toMatchObject({ status: "review", reviewNote: null });
  });

  it("decides on clients outside the reviewer's team, but edits only their own", async () => {
    const { f, use, author, save, act } = fixture();
    const other = await f.staff("account_manager", "Omar Other");
    const form = await use.create(author.cookie);
    expect(form.can).toMatchObject({ edit: true, review: false });
    const seen = await use.detail(other.cookie, form.id);
    expect(seen.can).toMatchObject({ edit: false, review: true, withdraw: true });
    expect((await save(other.cookie, seen)).statusCode).toBe(403);
    expect((await act(other.cookie, seen, "approve")).statusCode).toBe(204);
  });
});

describe("editing", () => {
  it("sends an author's change back to review and hides it from the client", async () => {
    const { f, use, client, reviewer, author, save, act, latest } = fixture();
    const form = await use.create(author.cookie);
    await act(reviewer.cookie, form, "approve");
    expect((await f.call(client, "GET", `/api/me/forms/${form.id}`)).statusCode).toBe(200);
    const released = await latest(form.id);
    expect((await save(author.cookie, released, { title: "New" })).json().status).toBe("review");
    expect((await f.call(client, "GET", `/api/me/forms/${form.id}`)).statusCode).toBe(404);
  });

  it("leaves a reviewer's change with the client and its waiting time alone", async () => {
    const { use, director, save } = fixture();
    const form = await use.create(director);
    const after = (await save(director, form, { title: "Sharper" })).json();
    expect(after).toMatchObject({ status: "with_client", since: form.since, title: "Sharper" });
  });

  it("refuses a second edit made from the same version", async () => {
    const { use, author, save, latest } = fixture();
    const form = await use.create(author.cookie);
    expect((await save(author.cookie, form, { title: "First" })).statusCode).toBe(200);
    expect((await save(author.cookie, form, { title: "Second" })).statusCode).toBe(409);
    expect((await latest(form.id)).title).toBe("First");
  });

  it("keeps question ids, so only what changed loses its drafts", async () => {
    const { f, use, director, client, save } = fixture();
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
    const { use, director, save } = fixture();
    const one = await use.create(director);
    const two = await use.create(director);
    const stolen = simple(question({ id: one.sections[0]!.questions[0]!.id }));
    expect((await save(director, two, { sections: stolen })).statusCode).toBe(400);
  });

  it("moves to another client only until it was first released", async () => {
    const { f, use, director, author, save } = fixture();
    const form = await use.create(author.cookie);
    expect((await save(author.cookie, form, { clientId: f.blueDune })).statusCode).toBe(404);
    const moved = (await save(director, form, { clientId: f.blueDune })).json();
    expect(moved.client.id).toBe(f.blueDune);
    const locked = await save(director, moved, { clientId: f.northwind });
    expect(locked.json().error.code).toBe("client_locked");
  });

  it("turns a simple form into sections and back", async () => {
    const { use, director, save } = fixture();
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
