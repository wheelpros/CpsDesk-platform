import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { DEMO_PASSWORD, eq, users, withTenant } from "@cpsdesk/db";
import { openEventStream, type EventStream } from "../support/event-stream";
import { signIn } from "../support/test-app";
import { messagingPeople } from "./support/messaging-people";

const people = messagingPeople();
const PUSH_KEY = "/api/push/key";
let baseUrl: string;
let member: string;
const streams: EventStream[] = [];

beforeAll(async () => {
  await people.testApp.app.listen(0, "127.0.0.1");
  baseUrl = await people.testApp.app.getUrl();
  member = await signIn(people.testApp.app, "acme", DEMO_PASSWORD, "teammate@acme.test");
});

afterAll(() => {
  for (const stream of streams) stream.close();
});

/** Replaces how the signed-in teammate joined, keeping their session. */
const joinedWith = (googleSubject: string | null) =>
  withTenant(people.owner.db, people.acmeId, (tx) =>
    tx
      .update(users)
      .set({ passwordHash: null, googleSubject, lastSignInAt: null })
      .where(eq(users.id, people.ids.teammate!)),
  );

async function openStream(): Promise<EventStream> {
  const stream = await openEventStream(baseUrl, "/api/live/stream", member);
  streams.push(stream);
  return stream;
}

const teammateSeenByManager = async () =>
  (await people.contactsOf(people.manager)).find((c) => c.userId === people.ids.teammate);

describe("a member who joined only through Google", () => {
  beforeAll(async () => {
    await joinedWith("google-teammate");
  });

  it("lists contacts and is listed for their account manager", async () => {
    const contacts = await people.contactsOf(member);
    expect(contacts.map((c) => c.role).sort()).toEqual(["account_manager", "director"]);
    expect(await teammateSeenByManager()).toBeDefined();
  });

  it("chats with the account manager both ways, with live events and push", async () => {
    const stream = await openStream();
    expect(stream.status).toBe(200);
    expect((await people.call(member, "GET", PUSH_KEY)).statusCode).toBe(200);

    const userId = people.ids["account-manager"]!;
    const opened = await people.open(member, { kind: "person", userId });
    expect(opened.statusCode, opened.body).toBe(201);
    const { id, readOnly } = opened.json();
    expect(readOnly).toBe(false);
    expect((await people.sendAs(member, id)).statusCode).toBe(201);
    const reply = await people.sendAs(people.manager, id);
    expect(reply.statusCode, reply.body).toBe(201);
    await stream.next<{ type: string; message: { id: string } }>(
      (e) => e.type === "message.created" && e.message.id === reply.json().id,
    );
  });
});

describe("an invited member who has not joined", () => {
  beforeAll(async () => {
    await joinedWith(null);
  });

  it("is refused Messages, the live stream and push, and is nobody's contact", async () => {
    expect((await people.call(member, "GET", "/api/messages/contacts")).statusCode).toBe(403);
    expect((await openStream()).status).toBe(403);
    expect((await people.call(member, "GET", PUSH_KEY)).statusCode).toBe(403);
    expect(await teammateSeenByManager()).toBeUndefined();
  });
});
