import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { DEMO_PASSWORD } from "@cpsdesk/db";
import { UnreadDigestService } from "../../../src/modules/messages/digest/unread-digest.service";
import { LastSeenRepository } from "../../../src/modules/messages/live/last-seen.repository";
import { agencyIdOf, caller, signInAs } from "../support/people";
import { changeStatus } from "../support/platform-access";
import { signIn, startTestApp, type TestApp } from "../support/test-app";

let testApp: TestApp;
let call: ReturnType<typeof caller>;
let manager: string;
let client: string;
let owner: { id: string; email: string };
let acmeId: string;
let chatId: string;

beforeAll(async () => {
  testApp = await startTestApp();
  call = caller(testApp.app);
  acmeId = await agencyIdOf(testApp.app, "acme");
  manager = await signInAs(testApp.app, "account_manager");
  client = await signInAs(testApp.app, "client");
  owner = (await call(client, "GET", "/api/auth/me")).json();
  const contacts = (await call(client, "GET", "/api/messages/contacts")).json().items;
  const sara = contacts.find((c: { role: string }) => c.role === "account_manager");
  chatId = (
    await call(client, "POST", "/api/messages/chats", { kind: "person", userId: sara.userId })
  ).json().id;
}, 120_000);

afterAll(async () => {
  await testApp?.close();
});

const sendAs = async (cookie: string, body: string) =>
  (
    await call(cookie, "POST", `/api/messages/chats/${chatId}/messages`, {
      body,
      replyToId: null,
      link: null,
      clientRef: crypto.randomUUID(),
    })
  ).json();
const emailsToOwner = () => testApp.mail.sent.filter((mail) => mail.to === owner.email);
/** The job the 15-minute delay would run. */
async function runDigest() {
  await testApp.app.get(UnreadDigestService).send({ agencyId: acmeId, userId: owner.id });
  await testApp.mailSettled();
}

describe("the unread messages email", () => {
  it("lists each chat with its unread count and sender only", async () => {
    await sendAs(manager, "The launch date is Friday");
    await sendAs(manager, "Call me");
    await runDigest();
    const [email] = emailsToOwner();
    expect(email?.subject).toBe("You have 2 unread messages");
    expect(email?.text).toContain("New message from \u2068Sara Account Manager\u2069 (2)");
    expect(JSON.stringify(email)).not.toMatch(/launch date|Call me/);
  });

  it("waits for a visit to the portal before the next one, and then only for news", async () => {
    const before = emailsToOwner().length;
    await runDigest();
    await sendAs(manager, "One more thing");
    await runDigest();
    expect(emailsToOwner()).toHaveLength(before);

    await testApp.app.get(LastSeenRepository).touch(acmeId, owner.id);
    await runDigest();
    expect(emailsToOwner()).toHaveLength(before + 1);
    await testApp.app.get(LastSeenRepository).touch(acmeId, owner.id);
    await runDigest();
    expect(emailsToOwner()).toHaveLength(before + 1);
  });

  it("isn't sent once the messages are read, or while the chat is muted", async () => {
    await testApp.app.get(LastSeenRepository).touch(acmeId, owner.id);
    const before = emailsToOwner().length;
    const latest = await sendAs(manager, "Read me");
    await call(client, "POST", `/api/messages/chats/${chatId}/marks`, {
      seq: latest.seq,
      read: true,
    });
    await runDigest();
    await call(client, "PUT", `/api/messages/chats/${chatId}/mute`, { duration: "8h" });
    await sendAs(manager, "While muted");
    await runDigest();
    await call(client, "PUT", `/api/messages/chats/${chatId}/mute`, { duration: "off" });
    expect(emailsToOwner()).toHaveLength(before);
  });

  it("waits while the agency is suspended", async () => {
    await testApp.app.get(LastSeenRepository).touch(acmeId, owner.id);
    const before = emailsToOwner().length;
    await sendAs(manager, "Are you there?");
    await changeStatus(testApp, "suspend", "acme");
    await runDigest();
    expect(emailsToOwner()).toHaveLength(before);
    await changeStatus(testApp, "reactivate", "acme");
    await runDigest();
    expect(emailsToOwner()).toHaveLength(before + 1);
  });

  it("can be turned off, by each person for themselves", async () => {
    const settings = () => call(client, "GET", "/api/messages/settings");
    expect((await settings()).json()).toEqual({ emailUnread: true });
    const off = await call(client, "PUT", "/api/messages/settings", { emailUnread: false });
    expect(off.json()).toEqual({ emailUnread: false });
    await testApp.app.get(LastSeenRepository).touch(acmeId, owner.id);
    const before = emailsToOwner().length;
    await sendAs(manager, "Quietly");
    await runDigest();
    expect(emailsToOwner()).toHaveLength(before);
    expect((await call(manager, "GET", "/api/messages/settings")).json()).toEqual({
      emailUnread: true,
    });
    const teammate = await signIn(testApp.app, "acme", DEMO_PASSWORD, "teammate@acme.test");
    expect((await call(teammate, "GET", "/api/messages/settings")).statusCode).toBe(200);
  });
});

it("sends a teammate's digest to them alone, without message content", async () => {
  const teammate = await signIn(testApp.app, "acme", DEMO_PASSWORD, "teammate@acme.test");
  const { id: userId, email } = (await call(teammate, "GET", "/api/auth/me")).json();
  const managerId = (await call(manager, "GET", "/api/auth/me")).json().id;
  const chat = (
    await call(teammate, "POST", "/api/messages/chats", { kind: "person", userId: managerId })
  ).json();
  const secret = "Private pricing details";
  const before = emailsToOwner().length;
  await call(manager, "POST", "/api/messages/chats/" + chat.id + "/messages", {
    body: secret,
    replyToId: null,
    link: null,
    clientRef: crypto.randomUUID(),
  });
  await testApp.app.get(UnreadDigestService).send({ agencyId: acmeId, userId });
  await testApp.mailSettled();
  const mail = testApp.mail.lastTo(email);
  expect(mail?.text).toContain("New message from \u2068Sara Account Manager\u2069");
  expect(JSON.stringify(mail)).not.toContain(secret);
  expect(emailsToOwner()).toHaveLength(before);
});
