import { beforeAll, expect, it } from "vitest";
import { clientAccounts, DEMO_PASSWORD, eq, withTenant } from "@cpsdesk/db";
import { signIn } from "../support/test-app";
import { messagingPeople } from "./support/messaging-people";

const people = messagingPeople();
const { open, listOf, sendAs } = people;
let teammate: string;

beforeAll(async () => {
  teammate = await signIn(people.testApp.app, "acme", DEMO_PASSWORD, "teammate@acme.test");
});

function target(memberId: string) {
  return { kind: "client", clientId: people.northwind, memberId };
}

async function chatFor(member: string, staffId: string) {
  const result = await open(member, { kind: "person", userId: staffId });
  expect(result.statusCode, result.body).toBe(201);
  return result.json().id as string;
}

it("creates one thread per member and answerer under simultaneous opens", async () => {
  const ids = new Set<string>();
  for (const [staff, staffId] of [
    [people.manager, people.ids["account-manager"]!],
    [people.director, people.ids.director!],
  ] as const) {
    for (const [member, memberId] of [
      [people.client, people.ids.client!],
      [teammate, people.ids.teammate!],
    ] as const) {
      const [id, repeat, fromStaff] = await Promise.all([
        chatFor(member, staffId),
        chatFor(member, staffId),
        open(staff, target(memberId)),
      ]);
      expect(repeat).toBe(id);
      expect(fromStaff.json()).toMatchObject({
        id,
        counterpart: {
          userId: memberId,
          clientRole: member === teammate ? "teammate" : "owner",
          company: { id: people.northwind },
        },
      });
      ids.add(id);
      expect((await sendAs(member, id)).statusCode).toBe(201);
    }
  }
  expect(ids.size).toBe(4);
  expect(await listOf(people.client)).toHaveLength(2);
  expect(await listOf(teammate)).toHaveLength(2);
  expect(await listOf(people.director)).toHaveLength(2);
  expect(await listOf(people.manager)).toHaveLength(2);
});

it("isolates every read, mutation, search and profile preview in both directions", async () => {
  for (const [member, other, memberId, word] of [
    [people.client, teammate, people.ids.client, "owneronly"],
    [teammate, people.client, people.ids.teammate, "privatebrief"],
  ] as const) {
    const id = await chatFor(member, people.ids["account-manager"]!);
    const url = "/api/messages/chats/" + id;
    const sent = await people.call(member, "POST", url + "/messages", {
      body: word,
      link: null,
      replyToId: null,
      clientRef: crypto.randomUUID(),
    });
    expect(sent.statusCode).toBe(201);
    const message = url + "/messages/" + sent.json().id;
    for (const res of await Promise.all([
      people.call(other, "GET", url),
      sendAs(other, id),
      people.call(other, "POST", url + "/marks", { seq: 1, read: true }),
      people.call(other, "PUT", url + "/mute", { duration: "8h" }),
      people.call(other, "PATCH", message, { body: "replace" }),
      people.call(other, "DELETE", message),
      people.call(other, "POST", url + "/typing"),
    ])) {
      expect(res.statusCode).toBe(404);
      expect(res.json()).toEqual({ error: { code: "not_found", message: "Not found" } });
    }
    expect((await listOf(other)).map((c) => c.id)).not.toContain(id);
    const search = "/api/messages/search?q=" + word;
    expect((await people.call(other, "GET", search)).json().items).toEqual([]);
    expect((await people.call(member, "GET", search)).json().items).toHaveLength(1);
    const profile = await people.call(
      people.manager,
      "GET",
      "/api/messages/clients/" + people.northwind + "/chat?memberId=" + memberId,
    );
    expect(profile.json().chat).toMatchObject({ id, counterpart: { userId: memberId } });
    expect(profile.json().recent.at(-1).body).toBe(word);
  }
});

it("changes the role label without handing either person's chat to the new owner", async () => {
  const manager = people.ids["account-manager"]!;
  const original = await chatFor(people.client, manager);
  const other = await chatFor(teammate, manager);
  await sendAs(people.client, original);
  await sendAs(teammate, other);
  const setOwner = (ownerUserId: string) =>
    withTenant(people.owner.db, people.acmeId, (tx) =>
      tx.update(clientAccounts).set({ ownerUserId }).where(eq(clientAccounts.id, people.northwind)),
    );
  await setOwner(people.ids.teammate!);
  try {
    expect(await chatFor(people.client, manager)).toBe(original);
    expect(await chatFor(teammate, manager)).toBe(other);
    const chats = await listOf(people.manager);
    expect(chats.find((c) => c.id === original)?.counterpart).toMatchObject({
      userId: people.ids.client,
      clientRole: "teammate",
    });
    expect(chats.find((c) => c.id === other)?.counterpart).toMatchObject({
      userId: people.ids.teammate,
      clientRole: "owner",
    });
    for (const [cookie, id] of [
      [teammate, original],
      [people.client, other],
    ] as const) {
      expect((await people.call(cookie, "GET", "/api/messages/chats/" + id)).statusCode).toBe(404);
    }
  } finally {
    await setOwner(people.ids.client!);
  }
});

it("removes a manager who loses Messages and blocks sending to their old chat", async () => {
  const userId = people.ids["account-manager"]!;
  const chat = await chatFor(teammate, userId);
  const change = async (allowed: false | null) => {
    const result = await people.call(people.director, "PUT", "/api/settings/permissions/roles", {
      changes: [{ role: "account_manager", permission: "pages.messages", allowed }],
    });
    expect(result.statusCode, result.body).toBe(200);
  };
  await change(false);
  try {
    expect((await people.contactsOf(teammate)).map((c) => c.userId)).toEqual([people.ids.director]);
    expect((await open(teammate, { kind: "person", userId })).statusCode).toBe(404);
    expect((await sendAs(teammate, chat)).statusCode).toBe(403);
    expect(
      (await people.call(teammate, "GET", "/api/messages/chats/" + chat)).json(),
    ).toMatchObject({ chat: { readOnly: true }, presence: null });
  } finally {
    await change(null);
  }
});

it("retains detached history for the original staff participant only", async () => {
  const chat = await chatFor(teammate, people.ids["account-manager"]!);
  await sendAs(teammate, chat);
  const removed = await people.call(
    people.director,
    "DELETE",
    "/api/clients/" + people.northwind + "/people/" + people.ids.teammate,
  );
  expect(removed.statusCode, removed.body).toBe(204);
  const url = "/api/messages/chats/" + chat;
  const history = (await people.call(people.manager, "GET", url)).json();
  expect(history.chat).toMatchObject({
    readOnly: true,
    counterpart: { userId: null, clientRole: null },
  });
  expect(history.items.length).toBeGreaterThan(0);
  expect((await sendAs(people.manager, chat)).statusCode).toBe(403);
  expect((await open(people.manager, target(people.ids.teammate!))).statusCode).toBe(404);
  for (const other of [people.client, people.director])
    expect((await people.call(other, "GET", url)).statusCode).toBe(404);
});
