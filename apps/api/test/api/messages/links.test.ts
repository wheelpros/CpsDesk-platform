import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createDb, DEMO_PASSWORD, eq, users, withTenant, type Db } from "@cpsdesk/db";
import { agencyIdOf, caller, signInAs } from "../support/people";
import { signIn, startTestApp, type TestApp } from "../support/test-app";

let testApp: TestApp;
let owner: { db: Db; pool: { end: () => Promise<void> } };
let call: ReturnType<typeof caller>;
let manager: string;
let client: string;
let chatId: string;
let project: { id: string; title: string };

type Card = { type: string; id: string; projectId: string | null; title: string | null };

beforeAll(async () => {
  testApp = await startTestApp();
  owner = createDb(testApp.database.ownerUrl, 1);
  const acmeId = await agencyIdOf(testApp.app, "acme");
  call = caller(testApp.app);
  manager = await signInAs(testApp.app, "account_manager");
  client = await signInAs(testApp.app, "client");
  const [sara] = await withTenant(owner.db, acmeId, (tx) =>
    tx.select().from(users).where(eq(users.email, "account-manager@acme.test")),
  );
  chatId = (
    await call(client, "POST", "/api/messages/chats", { kind: "person", userId: sara!.id })
  ).json().id;
  project = (await call(client, "GET", "/api/projects")).json().items[0];
}, 120_000);

afterAll(async () => {
  await owner?.pool.end();
  await testApp?.close();
});

const send = (cookie: string, link: object | null) =>
  call(cookie, "POST", `/api/messages/chats/${chatId}/messages`, {
    body: "About this",
    replyToId: null,
    link,
    clientRef: crypto.randomUUID(),
  });
const lastLinkOf = async (cookie: string): Promise<Card | null> =>
  (await call(cookie, "GET", `/api/messages/chats/${chatId}`)).json().items.at(-1).link;

describe("a link to a portal item", () => {
  it("shows its title to both sides when both can open it", async () => {
    expect(project).toBeDefined();
    const sent = await send(client, { type: "project", id: project.id });
    expect(sent.statusCode).toBe(201);
    const card = { type: "project", id: project.id, projectId: null, title: project.title };
    expect(sent.json().link).toEqual(card);
    expect(await lastLinkOf(manager)).toEqual(card);
  });

  it("can only point at what the writer can open", async () => {
    for (const link of [
      { type: "project", id: crypto.randomUUID() },
      { type: "form", id: crypto.randomUUID() },
      { type: "phase", id: crypto.randomUUID() },
      { type: "post", id: crypto.randomUUID() },
    ]) {
      expect((await send(client, link)).statusCode).toBe(404);
    }
  });

  it("goes when its message is deleted", async () => {
    const sent = (await send(client, { type: "project", id: project.id })).json();
    await call(client, "DELETE", `/api/messages/chats/${chatId}/messages/${sent.id}`);
    expect(await lastLinkOf(manager)).toBeNull();
  });
});

describe("the # picker", () => {
  it("offers what the writer may open, filtered by the search", async () => {
    const all: Card[] = (await call(client, "GET", "/api/messages/link-options")).json().items;
    expect(all.some((item) => item.id === project.id && item.type === "project")).toBe(true);
    const word = encodeURIComponent(project.title.slice(0, 4));
    const found: Card[] = (await call(client, "GET", `/api/messages/link-options?q=${word}`)).json()
      .items;
    expect(found.every((item) => item.title !== null)).toBe(true);
    expect(found.some((item) => item.id === project.id)).toBe(true);
  });

  it("is available to a client's teammate", async () => {
    const teammate = await signIn(testApp.app, "acme", DEMO_PASSWORD, "teammate@acme.test");
    expect((await call(teammate, "GET", "/api/messages/link-options")).statusCode).toBe(200);
  });
});
