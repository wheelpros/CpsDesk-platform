import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { DEMO_PASSWORD, demoEmail } from "@cpsdesk/db";
import { openEventStream, type EventStream } from "../support/event-stream";
import { recorderOf } from "../support/notifications";
import { agencyIdOf, caller, signInAs } from "../support/people";
import { signIn, startTestApp, type TestApp } from "../support/test-app";

let testApp: TestApp;
let baseUrl: string;
let call: ReturnType<typeof caller>;
let manager: string;
let client: string;
let chatId: string;
let managerId: string;
const streams: EventStream[] = [];

type Event = { type: string; [key: string]: unknown };
type MessageEvent = Event & { message: { id: string; body: string; sender: { mine: boolean } } };

beforeAll(async () => {
  testApp = await startTestApp({ redis: true });
  await testApp.app.listen(0, "127.0.0.1");
  baseUrl = await testApp.app.getUrl();
  call = caller(testApp.app);
  manager = await signInAs(testApp.app, "account_manager");
  client = await signInAs(testApp.app, "client");
  const contacts = (await call(client, "GET", "/api/messages/contacts")).json().items;
  managerId = contacts.find((c: { role: string }) => c.role === "account_manager").userId;
  chatId = (
    await call(client, "POST", "/api/messages/chats", { kind: "person", userId: managerId })
  ).json().id;
}, 120_000);

afterAll(async () => {
  for (const stream of streams) stream.close();
  await testApp?.close();
});

async function stream(cookie: string): Promise<EventStream> {
  const opened = await openEventStream(baseUrl, "/api/live/stream", cookie);
  streams.push(opened);
  return opened;
}

const send = (cookie: string, body: string) =>
  call(cookie, "POST", `/api/messages/chats/${chatId}/messages`, {
    body,
    replyToId: null,
    link: null,
    clientRef: crypto.randomUUID(),
  });

describe("the live stream", () => {
  it("brings a new message to both sides, each from their own point of view", async () => {
    const [managerTab, clientTab] = await Promise.all([stream(manager), stream(client)]);
    expect(managerTab.status).toBe(200);
    const sent = (await send(client, "Live hello")).json();

    const isSent = (e: MessageEvent) => e.type === "message.created" && e.message.id === sent.id;
    expect((await managerTab.next(isSent)).message).toMatchObject({
      body: "Live hello",
      sender: { mine: false },
    });
    expect((await clientTab.next(isSent)).message.sender.mine).toBe(true);
  });

  it("moves the sender's ticks when the other side reads", async () => {
    const clientTab = await stream(client);
    const sent = (await send(client, "Read me")).json();
    await call(manager, "POST", `/api/messages/chats/${chatId}/marks`, {
      seq: sent.seq,
      read: true,
    });
    const marks = await clientTab.next<Event>((e) => e.type === "chat.marks");
    expect(marks).toMatchObject({ chatId, read: sent.seq, delivered: sent.seq });
  });

  it("says who is typing to the other side only", async () => {
    const managerTab = await stream(manager);
    const res = await call(client, "POST", `/api/messages/chats/${chatId}/typing`);
    expect(res.statusCode).toBe(204);
    const typing = await managerTab.next<Event>((e) => e.type === "chat.typing");
    expect(typing).toEqual({ type: "chat.typing", chatId, name: "Northwind Owner" });
  });

  it("shows the other side online, then when they were last seen", async () => {
    const clientTab = await stream(client);
    const fresh = await signIn(
      testApp.app,
      "acme",
      DEMO_PASSWORD,
      demoEmail("account_manager", "acme"),
    );
    for (const open of streams.filter((s) => s !== clientTab)) open.close();
    const managerTab = await stream(fresh);
    const isManager = (online: boolean) => (e: Event) =>
      e.type === "presence" && e.userId === managerId && e.online === online;
    await clientTab.next(isManager(true));
    managerTab.close();
    const offline = await clientTab.next<Event>(isManager(false));
    expect(offline.lastSeenAt).toEqual(expect.any(String));

    const page = (await call(client, "GET", `/api/messages/chats/${chatId}`)).json();
    expect(page.presence).toMatchObject({ userId: managerId, online: false });
  });

  it("keeps the owner's and teammate's live messages and notifications separate", async () => {
    const teammate = await signIn(testApp.app, "acme", DEMO_PASSWORD, "teammate@acme.test");
    const tab = await stream(teammate);
    const ownerTab = await stream(client);
    expect(tab.status).toBe(200);
    const agencyId = await agencyIdOf(testApp.app, "acme");
    const notice = (event: Event) => event.type === "notifications.changed";
    const notifyOnly = async (cookie: string, recipient: EventStream, other: EventStream) => {
      const { id } = (await call(cookie, "GET", "/api/auth/me")).json();
      await recorderOf(testApp.app).notify(agencyId, {
        type: "forms.answered",
        targetId: crypto.randomUUID(),
        params: { title: "Private", actor: "Director" },
        recipientIds: [id],
      });
      expect(await recipient.next(notice)).toMatchObject({ arrived: true });
      await expect(other.next(notice, 150)).rejects.toThrow("no matching");
    };
    await notifyOnly(client, ownerTab, tab);
    await notifyOnly(teammate, tab, ownerTab);

    const own = (
      await call(teammate, "POST", "/api/messages/chats", { kind: "person", userId: managerId })
    ).json();
    await send(manager, "Owner only");
    await call(manager, "POST", "/api/messages/chats/" + own.id + "/messages", {
      body: "Teammate only",
      replyToId: null,
      link: null,
      clientRef: crypto.randomUUID(),
    });
    const next = (event: Event) => event.type === "message.created" || notice(event);
    expect(await tab.next(next)).toMatchObject({
      type: "message.created",
      message: { body: "Teammate only" },
    });
    expect(await ownerTab.next(next)).toMatchObject({
      type: "message.created",
      message: { body: "Owner only" },
    });
    await expect(ownerTab.next(next, 150)).rejects.toThrow("no matching");
    await expect(tab.next(next, 150)).rejects.toThrow("no matching");
  });
});
