import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { ClientFormPage, FormDetail, FormResponse, MyFormPage } from "@cpsdesk/contracts";
import { auditEvents, clientStaff, DEMO_PASSWORD, demoEmail, eq, withTenant } from "@cpsdesk/db";
import { asInput, checklist, formFixtures, question, simple } from "../support/form-fixtures";
import { PDF } from "../support/library-fixtures";
import type { MemoryObjectStore } from "../support/memory-object-store";
import { signInAs } from "../support/people";
import { projectFixtures, type ProjectFixtures } from "../support/project-fixtures";

import { signIn, startTestApp, type TestApp } from "../support/test-app";

let testApp: TestApp;
let f: ProjectFixtures;
let use: ReturnType<typeof formFixtures>;
let director: string;
let client: string;
let teammate: string;
let store: MemoryObjectStore;

beforeAll(async () => {
  testApp = await startTestApp();
  f = await projectFixtures(testApp);
  use = formFixtures(testApp, f);
  store = testApp.store as MemoryObjectStore;
  director = await signIn(testApp.app, "acme");
  client = await signInAs(testApp.app, "client");
  teammate = await signIn(testApp.app, "acme", DEMO_PASSWORD, "teammate@acme.test");
}, 240_000);

afterAll(async () => {
  await f?.close();
  await testApp?.close();
});

const myList = async (cookie: string, query = ""): Promise<MyFormPage> =>
  (await f.call(cookie, "GET", `/api/me/forms${query}`)).json();
const idsOf = (form: FormDetail) =>
  form.sections.flatMap((section) => section.questions.map((q) => q.id));
const textAnswer = (questionId: string, text: string) => ({ questionId, value: { text } });
const choiceAnswer = (questionId: string, ...choices: string[]) => ({
  questionId,
  value: { choices },
});
const fileAnswer = (questionId: string, fileId: string) => ({ questionId, value: { fileId } });

async function answered(overrides = {}): Promise<FormDetail> {
  const form = await use.create(director, overrides);
  const res = await use.submit(client, form, [textAnswer(idsOf(form)[0]!, "Sofas")]);
  if (res.statusCode !== 204) throw new Error(res.body);
  return form;
}

describe("a client's forms", () => {
  it("lists released ones, waiting first, with no author, note or reviewer", async () => {
    const waiting = await use.create(director, { title: "Waiting here" });
    const done = await answered({ title: "Answered here" });
    const page = await myList(client);
    const item = page.items.find((i) => i.id === waiting.id)!;
    expect(Object.keys(item).sort()).toEqual(
      ["firstQuestions", "id", "questionCount", "since", "started", "status", "title"].sort(),
    );
    expect((await myList(client, "?status=answered")).items.map((i) => i.id)).toContain(done.id);
    expect((await myList(client, "?status=waiting")).items.map((i) => i.id)).not.toContain(done.id);
    expect(page.counts.waiting + page.counts.answered).toBe(page.total);
  });

  it("belongs to the client's own company", async () => {
    const form = await use.create(director, { clientId: f.blueDune });
    expect((await f.call(client, "GET", `/api/me/forms/${form.id}`)).statusCode).toBe(404);
    expect((await use.submit(client, form, [])).statusCode).toBe(404);
  });
});

describe("drafts", () => {
  it("are each person's own, and say who else has started", async () => {
    const form = await use.create(director);
    const [first] = idsOf(form);
    const save = (cookie: string, answer: string) =>
      f.call(cookie, "PUT", `/api/me/forms/${form.id}/draft`, { answers: { [first!]: answer } });
    await save(client, "mine");
    await save(teammate, "theirs");
    expect(await use.mine(client, form.id)).toMatchObject({
      draft: { [first!]: "mine" },
      startedBy: ["Nora Teammate"],
      started: 1,
    });
    expect((await use.mine(teammate, form.id)).draft).toEqual({ [first!]: "theirs" });
  });

  it("can't be saved once the form is gone or answered", async () => {
    const form = await answered();
    const res = await f.call(client, "PUT", `/api/me/forms/${form.id}/draft`, { answers: {} });
    expect(res.statusCode).toBe(404);
  });
});

describe("sending answers", () => {
  it("is one per company, and names who sent it", async () => {
    const form = await use.create(director);
    const answers = [textAnswer(idsOf(form)[0]!, "  Sofas  ")];
    const [one, two] = await Promise.all([
      use.submit(client, form, answers),
      use.submit(teammate, form, answers),
    ]);
    expect([one.statusCode, two.statusCode].sort()).toEqual([204, 409]);
    const refused = one.statusCode === 409 ? one : two;
    expect(refused.json().error.code).toBe("form_answered");
    const mine = await use.mine(client, form.id);
    expect(mine).toMatchObject({ status: "answered", draft: {} });
    expect(mine.response!.answers).toEqual([
      { questionId: idsOf(form)[0], text: "Sofas", choices: null, file: null },
    ]);
    expect(refused.json().error.message).toContain(mine.response!.submittedBy);
  });

  it("needs the required answers and takes only what the questions allow", async () => {
    const form = await use.create(director, {
      sections: simple(
        question({ prompt: "Text" }),
        checklist(["A", "B"], { single: true, required: false }),
        question({ type: "file", prompt: "Logo", required: false }),
      ),
    });
    const [text, one, file] = idsOf(form);
    const good = textAnswer(text!, "yes");
    const refused = [
      [],
      [textAnswer(text!, "   ")],
      [good, good],
      [textAnswer(text!, "x".repeat(1001))],
      [good, choiceAnswer(one!, "A", "B")],
      [good, choiceAnswer(one!, "Z")],
      [good, textAnswer(one!, "A")],
      [good, textAnswer(file!, "logo.pdf")],
      [good, fileAnswer(file!, crypto.randomUUID())],
      [good, textAnswer(crypto.randomUUID(), "stray")],
    ];
    for (const answers of refused) {
      expect((await use.submit(client, form, answers)).statusCode).toBe(400);
    }
    expect((await use.submit(client, form, [good, choiceAnswer(one!, "B")])).statusCode).toBe(204);
  });

  it("won't take answers to a version the client hasn't seen", async () => {
    const form = await use.create(director);
    await f.call(director, "PUT", `/api/forms/${form.id}`, asInput(form, { title: "Changed" }));
    const res = await use.submit(client, form, [textAnswer(idsOf(form)[0]!, "late")]);
    expect(res.json().error.code).toBe("form_changed");
  });

  it("freezes the form", async () => {
    const form = await answered();
    const after: FormDetail = (await f.call(director, "GET", `/api/forms/${form.id}`)).json();
    expect(after).toMatchObject({ status: "completed", can: { edit: false, withdraw: false } });
    const edit = await f.call(director, "PUT", `/api/forms/${form.id}`, asInput(after));
    expect(edit.json().error.code).toBe("form_changed");
  });

  it("tells the author and the Director once each, with no answers inside", async () => {
    const before = testApp.mail.sent.length;
    await answered({ title: "Once only" });
    await testApp.mailSettled();
    const sent = testApp.mail.sent.slice(before).filter((m) => m.subject.includes("answered"));
    expect(sent.map((mail) => mail.to)).toEqual([demoEmail("director", "acme")]);
    expect(sent[0]!.text).not.toContain("Sofas");
  });
});

describe("files", () => {
  const withFile = () =>
    use.create(director, {
      sections: simple(question({ type: "file", prompt: "Your logo" })),
    });

  it("are uploaded for the question, sent with the answers and opened by both sides", async () => {
    const form = await withFile();
    const [logo] = idsOf(form);
    const first = await use.uploadFile(client, form.id, logo!, { name: "a.pdf", content: PDF });
    const second = await use.uploadFile(client, form.id, logo!, { name: "b.pdf", content: PDF });
    expect([first.statusCode, second.statusCode]).toEqual([201, 201]);
    expect(store.objects.size).toBe(1);
    const gone = await use.submit(client, form, [fileAnswer(logo!, first.json().id)]);
    expect(gone.statusCode).toBe(400);
    const sent = await use.submit(client, form, [fileAnswer(logo!, second.json().id)]);
    expect(sent.statusCode).toBe(204);
    const { response } = await use.mine(client, form.id);
    const file = response!.answers[0]!.file!;
    expect(file).toMatchObject({ name: "b.pdf", sizeBytes: PDF.length });
    expect((await f.call(client, "GET", file.downloadUrl)).statusCode).toBe(302);
    const staffSide: FormResponse = (
      await f.call(director, "GET", `/api/forms/${form.id}/response`)
    ).json();
    const link = staffSide.answers[0]!.file!.downloadUrl;
    expect((await f.call(director, "GET", link)).statusCode).toBe(302);
    expect((await f.call(client, "GET", link)).statusCode).toBe(403);
  });

  it("refuse programs, another person's upload, and questions that take none", async () => {
    const form = await withFile();
    const [logo] = idsOf(form);
    const html = { name: "a.pdf", content: Buffer.from("<html><script>1</script></html>") };
    expect((await use.uploadFile(client, form.id, logo!, html)).statusCode).toBe(415);
    const mine = (
      await use.uploadFile(client, form.id, logo!, { name: "a.pdf", content: PDF })
    ).json();
    expect((await use.submit(teammate, form, [fileAnswer(logo!, mine.id)])).statusCode).toBe(400);
    const textOnly = await use.create(director);
    const pdf = { name: "a.pdf", content: PDF };
    const wrong = await use.uploadFile(client, textOnly.id, idsOf(textOnly)[0]!, pdf);
    expect(wrong.statusCode).toBe(404);
    const cross = await use.uploadFile(client, textOnly.id, logo!, pdf);
    expect(cross.statusCode).toBe(404);
  });

  it("are limited to 5 MB and cleaned up when the form is withdrawn", async () => {
    const form = await withFile();
    const [logo] = idsOf(form);
    const big = { name: "a.pdf", content: Buffer.alloc(5 * 1024 * 1024 + 1, 32) };
    expect((await use.uploadFile(client, form.id, logo!, big)).statusCode).toBe(413);
    const before = store.objects.size;
    await use.uploadFile(client, form.id, logo!, { name: "a.pdf", content: PDF });
    expect(store.objects.size).toBe(before + 1);
    await f.call(director, "POST", `/api/forms/${form.id}/withdraw`, { version: form.version });
    expect(store.objects.size).toBe(before);
  });
});

describe("reading the answers", () => {
  const read = (cookie: string, id: string) => f.call(cookie, "GET", `/api/forms/${id}/response`);

  it("is for the author, the client's team and forms.responses", async () => {
    const form = await answered({ title: "Readable" });
    const onTeam = await f.staff("admin", "Tia Team");
    await use.assign(onTeam.id, f.northwind);
    const stranger = await f.staff("admin", "Sam Stranger");
    const trusted = await f.staff("admin", "Tom Trusted");
    await f.grant(trusted.id, "forms.responses");
    const reviewer = await f.staff("account_manager", "Rea Reviewer");
    expect((await read(director, form.id)).json()).toMatchObject({
      submittedBy: "Northwind Owner",
    });
    expect((await read(onTeam.cookie, form.id)).statusCode).toBe(200);
    expect((await read(trusted.cookie, form.id)).statusCode).toBe(200);
    expect((await read(stranger.cookie, form.id)).statusCode).toBe(404);
    expect((await read(reviewer.cookie, form.id)).statusCode).toBe(404);
    expect((await read(client, form.id)).statusCode).toBe(403);
    const listed = (await use.list(onTeam.cookie, "?q=Readable")).items;
    expect(listed[0]!.can).toMatchObject({ edit: false, sendAgain: false, readResponse: true });
    expect((await use.list(stranger.cookie, "?q=Readable")).items).toEqual([]);
  });

  it("stays open to the author after they leave the client's team", async () => {
    const author = await f.staff("account_manager", "Ava Author");
    await use.assign(author.id, f.northwind);
    const form = await use.create(author.cookie);
    await use.submit(client, form, [textAnswer(idsOf(form)[0]!, "Sofas")]);
    await withTenant(f.owner.db, f.acmeId, (tx) =>
      tx.delete(clientStaff).where(eq(clientStaff.userId, author.id)),
    );
    expect((await read(author.cookie, form.id)).statusCode).toBe(200);
  });

  it("exports a workbook, as text, and records it", async () => {
    const form = await use.create(director, { title: "Export me" });
    await use.submit(client, form, [textAnswer(idsOf(form)[0]!, "=1+1")]);
    const res = await f.call(director, "GET", `/api/forms/${form.id}/export`);
    expect(res.statusCode).toBe(200);
    expect(res.headers["content-disposition"]).toContain("Export me.xlsx");
    expect(res.rawPayload.subarray(0, 2).toString()).toBe("PK");
    const events = await withTenant(f.owner.db, f.acmeId, (tx) =>
      tx.select().from(auditEvents).where(eq(auditEvents.targetId, form.id)),
    );
    expect(events.map((event) => event.action)).toContain("form.response_exported");
  });
});

describe("a client's profile", () => {
  const profile = async (cookie: string, query = ""): Promise<ClientFormPage> =>
    (await f.call(cookie, "GET", `/api/clients/${f.northwind}/forms${query}`)).json();

  it("lists every form, or only the answered ones", async () => {
    const waiting = await use.create(director, { title: "Profile waiting" });
    const done = await answered({ title: "Profile answered" });
    const ids = (await profile(director)).items.map((i) => i.id);
    expect(ids).toEqual(expect.arrayContaining([waiting.id, done.id]));
    const responses = await profile(director, "?status=answered");
    expect(responses.items.map((i) => i.id)).not.toContain(waiting.id);
    expect(responses.items[0]).toMatchObject({ submittedBy: "Northwind Owner", canOpen: true });
  });

  it("follows the profile's own scope, and opening needs Forms", async () => {
    const outsider = await f.staff("account_manager", "Una Outsider");
    const url = `/api/clients/${f.northwind}/forms`;
    expect((await f.call(outsider.cookie, "GET", url)).statusCode).toBe(404);
    await use.assign(outsider.id, f.northwind);
    await f.grant(outsider.id, "pages.forms", false);
    const page = await profile(outsider.cookie);
    expect(page.total).toBeGreaterThan(0);
    expect(page.items.every((item) => !item.canOpen)).toBe(true);
  });
});

describe("merging clients", () => {
  it("moves the forms and their answers", async () => {
    const form = await use.create(director, { clientId: f.blueDune, title: "Moved" });
    const url = `/api/clients/${f.northwind}/merge`;
    const res = await f.call(director, "POST", url, { from: f.blueDune, confirm: "MERGE" });
    expect(res.statusCode, res.body).toBeLessThan(300);
    expect((await use.mine(client, form.id)).title).toBe("Moved");
  });
});
