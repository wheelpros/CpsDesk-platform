import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { MUTED_ALWAYS_UNTIL } from "@cpsdesk/contracts";
import { DEMO_PASSWORD } from "@cpsdesk/db";
import { caller, signInAs } from "../support/people";
import { signIn, startTestApp, type TestApp } from "../support/test-app";

let testApp: TestApp;
let call: ReturnType<typeof caller>;
let manager: string;
let client: string;
let chatId: string;

const browser = (name: string) => ({
  endpoint: `https://push.example.test/${name}`,
  keys: { p256dh: `p256dh-${name}`, auth: `auth-${name}` },
});

beforeAll(async () => {
  testApp = await startTestApp();
  call = caller(testApp.app);
  manager = await signInAs(testApp.app, "account_manager");
  client = await signInAs(testApp.app, "client");
  const contacts = (await call(client, "GET", "/api/messages/contacts")).json().items;
  const sara = contacts.find((c: { role: string }) => c.role === "account_manager");
  chatId = (
    await call(client, "POST", "/api/messages/chats", { kind: "person", userId: sara.userId })
  ).json().id;
}, 120_000);

afterAll(async () => {
  await testApp?.close();
});

const mute = (cookie: string, duration: string, id = chatId) =>
  call(cookie, "PUT", `/api/messages/chats/${id}/mute`, { duration });
const sendAs = (cookie: string, body: string) =>
  call(cookie, "POST", `/api/messages/chats/${chatId}/messages`, {
    body,
    replyToId: null,
    link: null,
    clientRef: crypto.randomUUID(),
  });
const subscribe = (cookie: string, name: string) =>
  call(cookie, "PUT", "/api/push/subscription", browser(name));

describe("muting a chat", () => {
  it("lasts eight hours, a week or always, and can be turned off", async () => {
    const eightHours = (await mute(client, "8h")).json();
    const hours = (Date.parse(eightHours.mutedUntil) - Date.now()) / 3_600_000;
    expect(hours).toBeGreaterThan(7.9);
    expect(hours).toBeLessThanOrEqual(8);
    expect((await mute(client, "always")).json().mutedUntil).toBe(MUTED_ALWAYS_UNTIL);
    expect((await mute(client, "off")).json().mutedUntil).toBeNull();
  });

  it("is each person's own, and only for their chats", async () => {
    await mute(client, "1w");
    const forManager = (await call(manager, "GET", "/api/messages/chats")).json().items;
    expect(forManager.find((c: { id: string }) => c.id === chatId)?.mutedUntil ?? null).toBeNull();
    const director = await signIn(testApp.app, "acme");
    expect((await mute(director, "8h")).statusCode).toBe(404);
    expect((await mute(client, "forever")).statusCode).toBe(400);
    await mute(client, "off");
  });
});

describe("browser push", () => {
  it("offers the server's key only to people who use Messages", async () => {
    expect((await call(client, "GET", "/api/push/key")).json()).toEqual({
      publicKey: "test-public-key",
    });
    const teammate = await signIn(testApp.app, "acme", DEMO_PASSWORD, "teammate@acme.test");
    expect((await call(teammate, "GET", "/api/push/key")).statusCode).toBe(200);
    expect((await subscribe(teammate, "teammate")).statusCode).toBe(204);
  });

  it("tells an away recipient about a new message, not its sender", async () => {
    expect((await subscribe(client, "client-phone")).statusCode).toBe(204);
    await subscribe(manager, "manager-laptop");
    await sendAs(manager, "Your proofs are ready");
    expect(testApp.push.to(browser("client-phone").endpoint).at(-1)?.payload).toEqual({
      title: expect.any(String),
      body: "New message from \u2068Sara Account Manager\u2069",
      url: `/messages?chat=${chatId}`,
      tag: chatId,
    });
    expect(testApp.push.to(browser("teammate").endpoint)).toHaveLength(0);
    expect(testApp.push.to(browser("manager-laptop").endpoint)).toHaveLength(0);
  });

  it("alerts only the right teammate and hides message text in both directions", async () => {
    const teammate = await signIn(testApp.app, "acme", DEMO_PASSWORD, "teammate@acme.test");
    const managerId = (await call(manager, "GET", "/api/auth/me")).json().id;
    const id = (
      await call(teammate, "POST", "/api/messages/chats", { kind: "person", userId: managerId })
    ).json().id;
    await subscribe(teammate, "teammate-device");
    await subscribe(client, "owner-device");
    await subscribe(manager, "staff-device");
    for (const [from, to, name] of [
      [manager, "teammate-device", "Sara Account Manager"],
      [teammate, "staff-device", "Nora Teammate"],
    ] as const) {
      const sent = await call(from, "POST", "/api/messages/chats/" + id + "/messages", {
        body: "Private content",
        link: null,
        replyToId: null,
        clientRef: crypto.randomUUID(),
      });
      expect(sent.statusCode).toBe(201);
      const payload = testApp.push.to(browser(to).endpoint).at(-1)?.payload;
      expect(payload).toMatchObject({
        body: "New message from \u2068" + name + "\u2069",
        url: "/messages?chat=" + id,
      });
      expect(JSON.stringify(payload)).not.toContain("Private content");
    }
    expect(testApp.push.to(browser("owner-device").endpoint)).toHaveLength(0);
  });

  it("stays quiet for a muted chat or an unsubscribed browser", async () => {
    const endpoint = browser("client-phone").endpoint;
    const before = testApp.push.to(endpoint).length;
    await mute(client, "8h");
    await sendAs(manager, "While muted");
    await mute(client, "off");
    await call(client, "DELETE", "/api/push/subscription", { endpoint });
    await sendAs(manager, "After unsubscribing");
    expect(testApp.push.to(endpoint)).toHaveLength(before);
  });

  it("forgets a browser the push service has dropped", async () => {
    await subscribe(client, "old-tablet");
    const endpoint = browser("old-tablet").endpoint;
    testApp.push.gone.add(endpoint);
    await sendAs(manager, "Hello?");
    testApp.push.gone.delete(endpoint);
    await sendAs(manager, "Hello again");
    expect(testApp.push.to(endpoint)).toHaveLength(0);
  });
});
