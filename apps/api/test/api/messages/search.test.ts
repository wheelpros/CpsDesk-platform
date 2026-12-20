import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { DEMO_PASSWORD } from "@cpsdesk/db";
import { caller, signInAs } from "../support/people";
import { signIn, startTestApp, type TestApp } from "../support/test-app";

let testApp: TestApp;
let call: ReturnType<typeof caller>;
let director: string;
let manager: string;
let client: string;
let managerChat: string;
let directorChat: string;

type Hit = { chatId: string; messageId: string; snippet: string; counterpart: { name: string } };

beforeAll(async () => {
  testApp = await startTestApp();
  call = caller(testApp.app);
  director = await signIn(testApp.app, "acme");
  manager = await signInAs(testApp.app, "account_manager");
  client = await signInAs(testApp.app, "client");
  const contacts = (await call(client, "GET", "/api/messages/contacts")).json().items;
  const chatWith = async (role: string) =>
    (
      await call(client, "POST", "/api/messages/chats", {
        kind: "person",
        userId: contacts.find((c: { role: string }) => c.role === role).userId,
      })
    ).json().id;
  managerChat = await chatWith("account_manager");
  directorChat = await chatWith("director");
}, 120_000);

afterAll(async () => {
  await testApp?.close();
});

const send = async (cookie: string, chatId: string, body: string) =>
  (
    await call(cookie, "POST", `/api/messages/chats/${chatId}/messages`, {
      body,
      replyToId: null,
      link: null,
      clientRef: crypto.randomUUID(),
    })
  ).json();
const search = (cookie: string, q: string) =>
  call(cookie, "GET", `/api/messages/search?q=${encodeURIComponent(q)}`);
const hitsOf = async (cookie: string, q: string): Promise<Hit[]> =>
  (await search(cookie, q)).json().items;

describe("searching messages", () => {
  it("finds words in either side's messages, whatever their case", async () => {
    const sent = await send(client, managerChat, "Where is the Spring INVOICE?");
    const [hit] = await hitsOf(manager, "spring invoice");
    expect(hit).toMatchObject({
      chatId: managerChat,
      messageId: sent.id,
      snippet: "Where is the Spring INVOICE?",
      counterpart: { name: "Northwind Owner" },
    });
    expect((await hitsOf(client, "spring invoice")).map((h) => h.messageId)).toEqual([sent.id]);
  });

  it("only looks in the viewer's own chats", async () => {
    await send(client, directorChat, "Private budget question");
    expect(await hitsOf(director, "budget question")).toHaveLength(1);
    expect(await hitsOf(manager, "budget question")).toHaveLength(0);
  });

  it("never finds a deleted message, and takes % and _ as plain text", async () => {
    const sent = await send(client, managerChat, "Discount of 50% please");
    await call(client, "DELETE", `/api/messages/chats/${managerChat}/messages/${sent.id}`);
    expect(await hitsOf(client, "50% please")).toHaveLength(0);
    await send(client, managerChat, "file_name.pdf");
    expect(await hitsOf(client, "%%")).toHaveLength(0);
    expect(await hitsOf(client, "file_name")).toHaveLength(1);
  });

  it("asks for two letters at least, and hides owner messages from teammates", async () => {
    expect((await search(client, "a")).statusCode).toBe(400);
    const teammate = await signIn(testApp.app, "acme", DEMO_PASSWORD, "teammate@acme.test");
    expect((await search(teammate, "invoice")).json().items).toEqual([]);
  });
});
