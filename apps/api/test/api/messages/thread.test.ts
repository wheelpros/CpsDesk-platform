import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { chatMessages, createDb, eq, sql, users, withTenant, type Db } from "@cpsdesk/db";
import { agencyIdOf, caller, signInAs } from "../support/people";
import { signIn, startTestApp, type TestApp } from "../support/test-app";

let testApp: TestApp;
let owner: { db: Db; pool: { end: () => Promise<void> } };
let acmeId: string;
let call: ReturnType<typeof caller>;
let manager: string;
let client: string;
let director: string;
let chatId: string;
let managerId: string;

type Message = {
  id: string;
  seq: number;
  body: string;
  deleted: boolean;
  editedAt: string | null;
  status: string | null;
  changeableUntil: string | null;
  clientRef: string | null;
  sender: { mine: boolean };
  replyTo: { id: string; preview: string; deleted: boolean } | null;
};

beforeAll(async () => {
  testApp = await startTestApp();
  owner = createDb(testApp.database.ownerUrl, 1);
  acmeId = await agencyIdOf(testApp.app, "acme");
  call = caller(testApp.app);
  director = await signIn(testApp.app, "acme");
  manager = await signInAs(testApp.app, "account_manager");
  client = await signInAs(testApp.app, "client");
  const [sara] = await withTenant(owner.db, acmeId, (tx) =>
    tx.select().from(users).where(eq(users.email, "account-manager@acme.test")),
  );
  managerId = sara!.id;
  chatId = (
    await call(client, "POST", "/api/messages/chats", { kind: "person", userId: managerId })
  ).json().id;
}, 120_000);

afterAll(async () => {
  await owner?.pool.end();
  await testApp?.close();
});

const url = (path = "") => `/api/messages/chats/${chatId}${path}`;
const send = (cookie: string, body: string, extra: object = {}) =>
  call(cookie, "POST", url("/messages"), {
    body,
    replyToId: null,
    link: null,
    clientRef: crypto.randomUUID(),
    ...extra,
  });
const pageOf = async (cookie: string): Promise<Message[]> =>
  (await call(cookie, "GET", url())).json().items;
const last = async (cookie: string) => (await pageOf(cookie)).at(-1)!;

describe("sending", () => {
  it("numbers messages and shows them to both sides", async () => {
    const res = await send(client, "  Hello Sara  ");
    expect(res.statusCode).toBe(201);
    const sent: Message = res.json();
    expect(sent).toMatchObject({ body: "Hello Sara", status: "sent", sender: { mine: true } });
    expect(sent.changeableUntil).not.toBeNull();
    expect(await last(manager)).toMatchObject({
      id: sent.id,
      status: null,
      changeableUntil: null,
      sender: { mine: false },
    });
  });

  it("lands once when a send is retried", async () => {
    const clientRef = crypto.randomUUID();
    const first = (await send(client, "Only once", { clientRef })).json();
    const again = (await send(client, "Only once", { clientRef })).json();
    expect(again.id).toBe(first.id);
    expect(first.clientRef).toBe(clientRef);
    expect((await pageOf(manager)).find((m) => m.id === first.id)?.clientRef).toBeNull();
    expect((await pageOf(manager)).filter((m) => m.body === "Only once")).toHaveLength(1);
  });

  it("refuses blank text and replies to other chats' messages", async () => {
    expect((await send(client, "   ")).statusCode).toBe(400);
    expect((await send(client, "x".repeat(2001))).statusCode).toBe(400);
    const other = (
      await call(client, "POST", "/api/messages/chats", {
        kind: "person",
        userId: (await call(client, "GET", "/api/messages/contacts")).json().items[0].userId,
      })
    ).json();
    const elsewhere = (
      await call(client, "POST", `/api/messages/chats/${other.id}/messages`, {
        body: "Hi",
        replyToId: null,
        link: null,
        clientRef: crypto.randomUUID(),
      })
    ).json();
    expect((await send(client, "Re", { replyToId: elsewhere.id })).statusCode).toBe(400);
  });

  it("quotes the message it replies to", async () => {
    const quoted = (await send(manager, "Your logo is ready")).json();
    const reply = (await send(client, "Thanks!", { replyToId: quoted.id })).json();
    expect(reply.replyTo).toEqual({
      id: quoted.id,
      senderName: "Sara Account Manager",
      preview: "Your logo is ready",
      deleted: false,
    });
  });
});

describe("read marks", () => {
  it("turn the sender's ticks to read and clear the reader's unread count", async () => {
    const sent = (await send(client, "Are you there?")).json();
    const unread = async () =>
      (await call(manager, "GET", "/api/messages/chats"))
        .json()
        .items.find((c: { id: string }) => c.id === chatId).unread;
    expect(await unread()).toBeGreaterThan(0);

    const mark = (read: boolean) => call(manager, "POST", url("/marks"), { seq: sent.seq, read });
    expect((await mark(false)).statusCode).toBe(204);
    expect((await last(client)).status).toBe("delivered");
    await mark(true);
    expect((await last(client)).status).toBe("read");
    expect(await unread()).toBe(0);
  });

  it("never move past the last message or backwards", async () => {
    await call(manager, "POST", url("/marks"), { seq: 100_000, read: true });
    await call(manager, "POST", url("/marks"), { seq: 1, read: true });
    expect((await last(client)).status).toBe("read");
  });
});

describe("editing and deleting", () => {
  it("is the sender's, while the message is young", async () => {
    const sent = (await send(client, "Typo here")).json();
    const edit = (cookie: string) =>
      call(cookie, "PATCH", url(`/messages/${sent.id}`), { body: "No typo" });
    expect((await edit(manager)).statusCode).toBe(404);
    const edited = (await edit(client)).json();
    expect(edited).toMatchObject({ body: "No typo" });
    expect(edited.editedAt).not.toBeNull();

    const reply = (await send(manager, "Noted", { replyToId: sent.id })).json();
    const deleted = (await call(client, "DELETE", url(`/messages/${sent.id}`))).json();
    expect(deleted).toMatchObject({ body: "", deleted: true, changeableUntil: null });
    const replyNow = (await pageOf(client)).find((m) => m.id === reply.id)!;
    expect(replyNow.replyTo).toMatchObject({ preview: "", deleted: true });
  });

  it("closes after five minutes", async () => {
    const sent = (await send(client, "Too late")).json();
    await withTenant(owner.db, acmeId, (tx) =>
      tx
        .update(chatMessages)
        .set({ createdAt: sql`now() - interval '6 minutes'` })
        .where(eq(chatMessages.id, sent.id)),
    );
    const edit = await call(client, "PATCH", url(`/messages/${sent.id}`), { body: "Changed" });
    expect(edit.statusCode).toBe(409);
    expect((await call(client, "DELETE", url(`/messages/${sent.id}`))).statusCode).toBe(409);
  });
});

describe("a chat that isn't yours", () => {
  it("is the same 404 for reading, sending and marking", async () => {
    for (const res of [
      await call(director, "GET", url()),
      await send(director, "Hi"),
      await call(director, "POST", url("/marks"), { seq: 1, read: true }),
      await call(client, "GET", "/api/messages/chats/not-a-uuid"),
      await call(client, "GET", `/api/messages/chats/${crypto.randomUUID()}`),
    ]) {
      expect(res.statusCode).toBe(404);
    }
  });
});
