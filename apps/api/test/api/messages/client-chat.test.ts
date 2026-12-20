import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { caller, signInAs } from "../support/people";
import { signIn, startTestApp, type TestApp } from "../support/test-app";

let testApp: TestApp;
let call: ReturnType<typeof caller>;
let director: string;
let manager: string;
let superAdmin: string;
let client: string;
const clientIds: Record<string, string> = {};

const owners: Record<string, string> = {};
type Contact = {
  company: { name: string };
  clientRole: string;
  userId: string;
  clientId: string | null;
};

beforeAll(async () => {
  testApp = await startTestApp();
  call = caller(testApp.app);
  director = await signIn(testApp.app, "acme");
  manager = await signInAs(testApp.app, "account_manager");
  superAdmin = await signInAs(testApp.app, "super_admin");
  client = await signInAs(testApp.app, "client");
  const contacts: Contact[] = (await call(director, "GET", "/api/messages/contacts")).json().items;
  for (const contact of contacts)
    if (contact.clientId && contact.clientRole === "owner") {
      clientIds[contact.company.name] = contact.clientId;
      owners[contact.clientId] = contact.userId;
    }
}, 120_000);

afterAll(async () => {
  await testApp?.close();
});

const previewOf = (cookie: string, clientId: string) =>
  call(
    cookie,
    "GET",
    `/api/messages/clients/${clientId}/chat?memberId=${owners[clientId] ?? crypto.randomUUID()}`,
  );

async function sendToNorthwind(cookie: string, bodies: string[]) {
  const chat = (
    await call(cookie, "POST", "/api/messages/chats", {
      kind: "client",
      clientId: clientIds["Northwind Trading"],
      memberId: owners[clientIds["Northwind Trading"]!],
    })
  ).json();
  for (const body of bodies) {
    await call(cookie, "POST", `/api/messages/chats/${chat.id}/messages`, {
      body,
      replyToId: null,
      link: null,
      clientRef: crypto.randomUUID(),
    });
  }
}

describe("a client's chat on their profile", () => {
  it("is empty until someone writes", async () => {
    const res = await previewOf(director, clientIds["Northwind Trading"]!);
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ chat: null, recent: [] });
  });

  it("shows the viewer's own chat: its latest three messages, oldest first", async () => {
    await sendToNorthwind(manager, ["One", "Two", "Three", "Four"]);
    await sendToNorthwind(director, ["From the Director"]);
    const mine = (await previewOf(manager, clientIds["Northwind Trading"]!)).json();
    expect(mine.recent.map((m: { body: string }) => m.body)).toEqual(["Two", "Three", "Four"]);
    expect(mine.chat.counterpart.name).toBe("Northwind Owner");
    const theirs = (await previewOf(director, clientIds["Northwind Trading"]!)).json();
    expect(theirs.recent.map((m: { body: string }) => m.body)).toEqual(["From the Director"]);
  });

  it("marks nothing as read", async () => {
    const before = (await call(client, "GET", "/api/messages/chats")).json().items;
    await previewOf(manager, clientIds["Northwind Trading"]!);
    const after = (await call(client, "GET", "/api/messages/chats")).json().items;
    expect(after).toEqual(before);
    expect(before.some((chat: { unread: number }) => chat.unread > 0)).toBe(true);
  });

  it("is the same 404 for clients the viewer doesn't answer, unknown and malformed ids", async () => {
    for (const [cookie, id] of [
      [manager, clientIds["Blue Dune Cafe"]!],
      [superAdmin, clientIds["Northwind Trading"]!],
      [director, crypto.randomUUID()],
      [director, "not-an-id"],
      [client, clientIds["Northwind Trading"]!],
    ] as const) {
      const res = await previewOf(cookie, id);
      expect(res.statusCode).toBe(404);
      expect(res.json()).toEqual({ error: { code: "not_found", message: "Not found" } });
    }
  });
});
