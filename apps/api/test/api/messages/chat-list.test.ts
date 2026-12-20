import { describe, expect, it } from "vitest";
import { DEMO_PASSWORD, users, withTenant } from "@cpsdesk/db";
import { hash } from "@node-rs/argon2";
import { messagingPeople } from "./support/messaging-people";

const people = messagingPeople();
const { contactsOf, open, listOf, sendAs } = people;

describe("the chat list", () => {
  it("shows chats once they have messages, and only to their two sides", async () => {
    const chat = (
      await open(people.client, { kind: "person", userId: people.ids.director })
    ).json();
    expect((await listOf(people.director)).map((c) => c.id)).not.toContain(chat.id);
    await sendAs(people.director, chat.id);
    expect((await listOf(people.director)).map((c) => c.id)).toContain(chat.id);
    expect((await listOf(people.client)).map((c) => c.id)).toContain(chat.id);
    expect((await listOf(people.manager)).map((c) => c.id)).not.toContain(chat.id);
  });

  it("counts unread messages on the menu badge", async () => {
    const badge = async (cookie: string) =>
      (await people.call(cookie, "GET", "/api/shell/counts")).json().messages;
    const chat = (
      await open(people.client, { kind: "person", userId: people.ids.director })
    ).json();
    const before = await badge(people.client);
    await sendAs(people.director, chat.id);
    expect(await badge(people.client)).toBe(before + 1);
  });

  it("keeps a former account manager's chat for the client to read only", async () => {
    const chat = (
      await open(people.manager, {
        kind: "client",
        clientId: people.northwind,
        memberId: people.ids.client,
      })
    ).json();
    await sendAs(people.manager, chat.id);
    const [karim] = await withTenant(people.owner.db, people.acmeId, async (tx) =>
      tx
        .insert(users)
        .values({
          agencyId: people.acmeId,
          kind: "staff",
          role: "account_manager",
          name: "Karim Manager",
          email: "karim.manager@acme.test",
          passwordHash: await hash(DEMO_PASSWORD),
        })
        .returning(),
    );
    const replace = (userId: string) =>
      people.call(people.director, "POST", `/api/clients/${people.northwind}/staff`, { userId });
    expect((await replace(karim!.id)).statusCode).toBe(200);

    const seen = (await listOf(people.client)).find((c) => c.id === chat.id)!;
    expect(seen).toMatchObject({ readOnly: true, counterpart: { role: "former_account_manager" } });
    expect((await listOf(people.manager)).map((c) => c.id)).not.toContain(chat.id);
    expect((await contactsOf(people.client)).map((c) => c.name)).toEqual([
      "Karim Manager",
      "Acme Director",
    ]);

    expect((await sendAs(people.client, chat.id)).statusCode).toBe(403);
    const fresh = (await open(people.client, { kind: "person", userId: karim!.id })).json();
    expect(fresh).toMatchObject({ lastMessage: null, readOnly: false });
    expect(fresh.id).not.toBe(chat.id);
    await replace(people.ids["account-manager"]!);
  });
});
