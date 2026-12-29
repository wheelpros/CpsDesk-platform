import { HELP_ANSWER_TEXT_MAX_LENGTH, MAX_HELP_QUESTIONS } from "@cpsdesk/contracts";
import { STAFF_ROLES } from "@cpsdesk/permissions";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { demoStaffIds } from "../settings/settings-calls";
import { caller, signInAs } from "../support/people";
import { hostOf, signIn, startTestApp, type TestApp } from "../support/test-app";

const QUESTIONS = "/api/settings/help-questions";

let testApp: TestApp;
let call: ReturnType<typeof caller>;
let director: string;
let client: string;

beforeAll(async () => {
  testApp = await startTestApp();
  call = caller(testApp.app);
  director = await signIn(testApp.app, "acme");
  client = await signInAs(testApp.app, "client");
}, 120_000);

afterAll(async () => {
  await testApp?.close();
});

const entry = (question: string, more: object = {}) => ({
  question,
  answer: "<p>Yes.</p>",
  hidden: false,
  ...more,
});
const add = (question: string, more?: object) =>
  call(director, "POST", QUESTIONS, entry(question, more));
const itemsAt = async (cookie: string, url: string) =>
  (await call(cookie, "GET", url)).json().items as { id: string; question: string }[];
const read = async () => (await itemsAt(client, "/api/help-center")).map((item) => item.question);

describe("the Help Center", () => {
  it("is empty until the agency writes it, then shows clients what is not hidden, in its order", async () => {
    expect(await read()).toEqual([]);
    const first = (await add("First")).json();
    const second = (await add("Second", { hidden: true })).json();
    const third = (await add("Third")).json();
    expect(await read()).toEqual(["First", "Third"]);
    expect(await itemsAt(client, "/api/help-center")).toContainEqual({
      id: first.id,
      question: "First",
      answer: "<p>Yes.</p>",
    });

    const ids = [third.id, second.id, first.id];
    const order = await call(director, "PUT", `${QUESTIONS}/order`, { ids });
    expect(order.json().items.map(({ id }: { id: string }) => id)).toEqual(ids);
    await call(director, "PUT", `${QUESTIONS}/${second.id}`, entry("Second, at last"));
    expect(await read()).toEqual(["Third", "Second, at last", "First"]);

    for (const id of ids) {
      expect((await call(director, "DELETE", `${QUESTIONS}/${id}`)).statusCode).toBe(204);
    }
    expect(await read()).toEqual([]);
  });

  it("keeps an answer's formatting and nothing that could run", async () => {
    const saved = await add("Safe?", {
      answer: '<p onclick="steal()">See <a href="javascript:x()">this</a><script>x()</script></p>',
    });
    expect(saved.json().answer).toBe("<p>See this</p>");
    await call(director, "DELETE", `${QUESTIONS}/${saved.json().id}`);
  });

  it("needs a question, an answer someone can read, and a sensible length", async () => {
    for (const wrong of [
      entry(" "),
      entry("Q".repeat(201)),
      entry("Empty?", { answer: "<p><br></p>" }),
      entry("Long?", { answer: `<p>${"a".repeat(HELP_ANSWER_TEXT_MAX_LENGTH + 1)}</p>` }),
    ]) {
      expect((await call(director, "POST", QUESTIONS, wrong)).statusCode).toBe(400);
    }
  });

  it("answers a missing and a malformed id with the same 404, and refuses a partial order", async () => {
    const { id } = (await add("Kept")).json();
    for (const missing of [crypto.randomUUID(), "nonsense"]) {
      expect(
        (await call(director, "PUT", `${QUESTIONS}/${missing}`, entry("Gone"))).statusCode,
      ).toBe(404);
      expect((await call(director, "DELETE", `${QUESTIONS}/${missing}`)).statusCode).toBe(404);
    }
    await add("Also kept");
    for (const ids of [[id], [id, id], [id, crypto.randomUUID()]]) {
      expect((await call(director, "PUT", `${QUESTIONS}/order`, { ids })).statusCode).toBe(400);
    }
  });

  it("stops at its limit", async () => {
    const { length } = await itemsAt(director, QUESTIONS);
    for (let n = length; n < MAX_HELP_QUESTIONS; n++) await add(`Question ${n}`);
    const refused = await add("One too many");
    expect(refused.statusCode).toBe(409);
    expect(refused.json().error.code).toBe("help_center_full");
  });

  it("tells Tracking who changed what", async () => {
    const [question] = await itemsAt(director, QUESTIONS);
    await call(director, "PUT", `${QUESTIONS}/${question!.id}`, entry("Renamed"));
    await call(director, "DELETE", `${QUESTIONS}/${question!.id}`);
    const events = (await call(director, "GET", "/api/audit-events?page=1")).json().items;
    expect(events.slice(0, 2)).toEqual([
      expect.objectContaining({ action: "help_question.removed" }),
      expect.objectContaining({
        action: "help_question.changed",
        changes: [expect.objectContaining({ before: question!.question, after: "Renamed" })],
      }),
    ]);
  });
});

describe("who writes the Help Center", () => {
  it.each(STAFF_ROLES)("keeps it from %s until the Director allows it", async (role) => {
    const cookie = await signInAs(testApp.app, role);
    expect((await call(cookie, "GET", QUESTIONS)).statusCode).toBe(403);
    expect((await call(cookie, "POST", QUESTIONS, entry("Mine"))).statusCode).toBe(403);
  });

  it("opens it, and no other setting, to someone the Director allows", async () => {
    const { admin } = await demoStaffIds(call, director);
    await call(director, "PUT", `/api/settings/permissions/people/${admin}`, {
      changes: [{ permission: "help.manage", allowed: true }],
    });
    const cookie = await signInAs(testApp.app, "admin");
    expect((await call(cookie, "GET", QUESTIONS)).statusCode).toBe(200);
    expect((await call(cookie, "POST", QUESTIONS, entry("From the Admin"))).statusCode).toBe(201);
    for (const url of ["/api/settings/company", "/api/settings/slides", "/api/settings/staff"]) {
      expect((await call(cookie, "GET", url)).statusCode, url).toBe(403);
    }
  });

  it("never lets a client write it, nor a visitor read it", async () => {
    expect((await call(client, "GET", QUESTIONS)).statusCode).toBe(403);
    expect((await call(client, "POST", QUESTIONS, entry("Mine"))).statusCode).toBe(403);
    const visitor = await testApp.app.inject({
      url: "/api/help-center",
      headers: { host: hostOf("acme") },
    });
    expect(visitor.statusCode).toBe(401);
  });
});
