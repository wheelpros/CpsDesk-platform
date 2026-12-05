import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { clientAccounts, createDb, DEMO_PASSWORD, users, withTenant, type Db } from "@cpsdesk/db";
import { hash } from "@node-rs/argon2";
import { agencyIdOf, caller, signInAs } from "../support/people";
import { signIn, startTestApp, type TestApp } from "../support/test-app";

let testApp: TestApp;
let owner: { db: Db; pool: { end: () => Promise<void> } };
let acmeId: string;
let call: ReturnType<typeof caller>;
let director: string;
let manager: string;
let superAdmin: string;
let client: string;
let northwind: string;
let blueDune: string;
const ids: Record<string, string> = {};

type Contact = { role: string; name: string; userId: string | null; clientId: string | null };
type Summary = { id: string; kind: string; readOnly: boolean; counterpart: Contact };

beforeAll(async () => {
  testApp = await startTestApp();
  owner = createDb(testApp.database.ownerUrl, 1);
  acmeId = await agencyIdOf(testApp.app, "acme");
  call = caller(testApp.app);
  director = await signIn(testApp.app, "acme");
  manager = await signInAs(testApp.app, "account_manager");
  superAdmin = await signInAs(testApp.app, "super_admin");
  client = await signInAs(testApp.app, "client");
  const [accounts, people] = await withTenant(owner.db, acmeId, (tx) =>
    Promise.all([tx.select().from(clientAccounts), tx.select().from(users)]),
  );
  northwind = accounts.find((a) => a.name === "Northwind Trading")!.id;
  blueDune = accounts.find((a) => a.name === "Blue Dune Cafe")!.id;
  for (const person of people) ids[person.email.split("@")[0]!] = person.id;
}, 120_000);

afterAll(async () => {
  await owner?.pool.end();
  await testApp?.close();
});

const contactsOf = async (cookie: string): Promise<Contact[]> =>
  (await call(cookie, "GET", "/api/messages/contacts")).json().items;
const open = (cookie: string, body: object) => call(cookie, "POST", "/api/messages/chats", body);
const listOf = async (cookie: string): Promise<Summary[]> =>
  (await call(cookie, "GET", "/api/messages/chats")).json().items;

const sendAs = (cookie: string, chatId: string) =>
  call(cookie, "POST", `/api/messages/chats/${chatId}/messages`, {
    body: "Hello",
    replyToId: null,
    link: null,
    clientRef: crypto.randomUUID(),
  });

describe("who a client's owner can message", () => {
  it("is the Director and their account manager", async () => {
    const contacts = await contactsOf(client);
    expect(contacts.map((c) => [c.role, c.name])).toEqual([
      ["director", "Acme Director"],
      ["account_manager", "Sara Account Manager"],
    ]);
  });

  it("isn't anyone else on the staff, and teammates can't use Messages", async () => {
    expect((await open(client, { kind: "person", userId: ids["super-admin"] })).statusCode).toBe(
      404,
    );
    expect((await open(client, { kind: "client", clientId: northwind })).statusCode).toBe(404);
    const teammate = await signIn(testApp.app, "acme", DEMO_PASSWORD, "teammate@acme.test");
    expect((await call(teammate, "GET", "/api/messages/chats")).statusCode).toBe(403);
    expect((await call(teammate, "GET", "/api/auth/me")).json().ownsCompany).toBe(false);
  });

  it("opens one chat per person, the same one from either side", async () => {
    const fromClient = (
      await open(client, { kind: "person", userId: ids["account-manager"] })
    ).json();
    const fromManager = (await open(manager, { kind: "client", clientId: northwind })).json();
    expect(fromManager.id).toBe(fromClient.id);
    expect(fromClient.counterpart).toMatchObject({ role: "account_manager", clientId: null });
    expect(fromManager.counterpart).toMatchObject({ role: "client", name: "Northwind Trading" });

    const withDirector = (await open(client, { kind: "person", userId: ids.director })).json();
    expect(withDirector.id).not.toBe(fromClient.id);
  });
});

describe("who staff can message", () => {
  it("is every colleague, and the clients they answer", async () => {
    const forManager = await contactsOf(manager);
    expect(forManager.filter((c) => c.role === "client").map((c) => c.name)).toEqual([
      "Northwind Trading",
    ]);
    expect(forManager.some((c) => c.userId === ids["account-manager"])).toBe(false);
    const forDirector = await contactsOf(director);
    expect(forDirector.filter((c) => c.role === "client").map((c) => c.name)).toEqual([
      "Blue Dune Cafe",
      "Northwind Trading",
    ]);
    expect((await contactsOf(superAdmin)).some((c) => c.role === "client")).toBe(false);
  });

  it("refuses clients they don't answer with the same 404", async () => {
    for (const body of [
      { kind: "client", clientId: blueDune },
      { kind: "client", clientId: crypto.randomUUID() },
    ]) {
      expect((await open(manager, body)).statusCode).toBe(404);
    }
    expect((await open(superAdmin, { kind: "client", clientId: northwind })).statusCode).toBe(404);
    expect(
      (await open(manager, { kind: "person", userId: ids["account-manager"] })).statusCode,
    ).toBe(404);
  });

  it("shares one staff chat between two colleagues", async () => {
    const a = (await open(manager, { kind: "person", userId: ids["super-admin"] })).json();
    const b = (await open(superAdmin, { kind: "person", userId: ids["account-manager"] })).json();
    expect(a.id).toBe(b.id);
    expect(a.kind).toBe("staff");
  });
});

describe("the chat list", () => {
  it("shows chats once they have messages, and only to their two sides", async () => {
    const chat = (await open(client, { kind: "person", userId: ids.director })).json();
    expect((await listOf(director)).map((c) => c.id)).not.toContain(chat.id);
    await sendAs(director, chat.id);
    expect((await listOf(director)).map((c) => c.id)).toContain(chat.id);
    expect((await listOf(client)).map((c) => c.id)).toContain(chat.id);
    expect((await listOf(manager)).map((c) => c.id)).not.toContain(chat.id);
  });

  it("counts unread messages on the menu badge", async () => {
    const badge = async (cookie: string) =>
      (await call(cookie, "GET", "/api/shell/counts")).json().messages;
    const chat = (await open(client, { kind: "person", userId: ids.director })).json();
    const before = await badge(client);
    await sendAs(director, chat.id);
    expect(await badge(client)).toBe(before + 1);
  });

  it("keeps a former account manager's chat for the client to read only", async () => {
    const chat = (await open(manager, { kind: "client", clientId: northwind })).json();
    await sendAs(manager, chat.id);
    const [karim] = await withTenant(owner.db, acmeId, async (tx) =>
      tx
        .insert(users)
        .values({
          agencyId: acmeId,
          kind: "staff",
          role: "account_manager",
          name: "Karim Manager",
          email: "karim.manager@acme.test",
          passwordHash: await hash(DEMO_PASSWORD),
        })
        .returning(),
    );
    const replace = (userId: string) =>
      call(director, "POST", `/api/clients/${northwind}/staff`, { userId });
    expect((await replace(karim!.id)).statusCode).toBe(200);

    const seen = (await listOf(client)).find((c) => c.id === chat.id)!;
    expect(seen).toMatchObject({ readOnly: true, counterpart: { role: "former_account_manager" } });
    expect((await listOf(manager)).map((c) => c.id)).not.toContain(chat.id);
    expect((await contactsOf(client)).map((c) => c.name)).toEqual([
      "Acme Director",
      "Karim Manager",
    ]);

    await replace(ids["account-manager"]!);
  });
});
