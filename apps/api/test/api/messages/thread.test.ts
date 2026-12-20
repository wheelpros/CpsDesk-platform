import { describe, expect, it } from "vitest";
import { clientChatWithManager, type ThreadMessage } from "./support/client-chat";

const chat = clientChatWithManager();
const { url, send, pageOf } = chat;
const last = async (cookie: string) => (await pageOf(cookie)).at(-1)!;

describe("sending", () => {
  it("numbers messages and shows them to both sides", async () => {
    const res = await send(chat.client, "  Hello Sara  ");
    expect(res.statusCode).toBe(201);
    const sent: ThreadMessage = res.json();
    expect(sent).toMatchObject({ body: "Hello Sara", status: "sent", sender: { mine: true } });
    expect(sent.changeableUntil).not.toBeNull();
    expect(await last(chat.manager)).toMatchObject({
      id: sent.id,
      status: null,
      changeableUntil: null,
      sender: { mine: false },
    });
  });

  it("lands once when a send is retried", async () => {
    const clientRef = crypto.randomUUID();
    const first = (await send(chat.client, "Only once", { clientRef })).json();
    const again = (await send(chat.client, "Only once", { clientRef })).json();
    expect(again.id).toBe(first.id);
    expect(first.clientRef).toBe(clientRef);
    expect((await pageOf(chat.manager)).find((m) => m.id === first.id)?.clientRef).toBeNull();
    expect((await pageOf(chat.manager)).filter((m) => m.body === "Only once")).toHaveLength(1);
  });

  it("refuses blank text and replies to other chats' messages", async () => {
    expect((await send(chat.client, "   ")).statusCode).toBe(400);
    expect((await send(chat.client, "x".repeat(2001))).statusCode).toBe(400);
    const other = (
      await chat.call(chat.client, "POST", "/api/messages/chats", {
        kind: "person",
        userId: (await chat.call(chat.director, "GET", "/api/auth/me")).json().id,
      })
    ).json();
    expect(other.id).not.toBe(chat.chatId);
    const elsewhere = (
      await chat.call(chat.client, "POST", `/api/messages/chats/${other.id}/messages`, {
        body: "Hi",
        replyToId: null,
        link: null,
        clientRef: crypto.randomUUID(),
      })
    ).json();
    expect(elsewhere.id).toBeTypeOf("string");
    expect((await send(chat.client, "Re", { replyToId: elsewhere.id })).statusCode).toBe(400);
  });

  it("quotes the message it replies to", async () => {
    const quoted = (await send(chat.manager, "Your logo is ready")).json();
    const reply = (await send(chat.client, "Thanks!", { replyToId: quoted.id })).json();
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
    const sent = (await send(chat.client, "Are you there?")).json();
    const unread = async () =>
      (await chat.call(chat.manager, "GET", "/api/messages/chats"))
        .json()
        .items.find((c: { id: string }) => c.id === chat.chatId).unread;
    expect(await unread()).toBeGreaterThan(0);

    const mark = (read: boolean) =>
      chat.call(chat.manager, "POST", url("/marks"), { seq: sent.seq, read });
    expect((await mark(false)).statusCode).toBe(204);
    expect((await last(chat.client)).status).toBe("delivered");
    await mark(true);
    expect((await last(chat.client)).status).toBe("read");
    expect(await unread()).toBe(0);
  });

  it("never move past the last message or backwards", async () => {
    await chat.call(chat.manager, "POST", url("/marks"), { seq: 100_000, read: true });
    await chat.call(chat.manager, "POST", url("/marks"), { seq: 1, read: true });
    expect((await last(chat.client)).status).toBe("read");
  });
});

describe("a chat that isn't yours", () => {
  it("is the same 404 for reading, sending and marking", async () => {
    for (const res of [
      await chat.call(chat.director, "GET", url()),
      await send(chat.director, "Hi"),
      await chat.call(chat.director, "POST", url("/marks"), { seq: 1, read: true }),
      await chat.call(chat.client, "GET", "/api/messages/chats/not-a-uuid"),
      await chat.call(chat.client, "GET", `/api/messages/chats/${crypto.randomUUID()}`),
    ]) {
      expect(res.statusCode).toBe(404);
    }
  });
});
