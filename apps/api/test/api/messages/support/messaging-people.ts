import { afterAll, beforeAll } from "vitest";
import { clientAccounts, createDb, users, withTenant, type Db } from "@cpsdesk/db";
import { agencyIdOf, caller, signInAs } from "../../support/people";
import { signIn, startTestApp, type TestApp } from "../../support/test-app";

export type Contact = {
  role: string;
  name: string;
  userId: string | null;
  clientId: string | null;
};
export type Summary = { id: string; kind: string; readOnly: boolean; counterpart: Contact };

export interface MessagingPeople {
  testApp: TestApp;
  owner: { db: Db; pool: { end: () => Promise<void> } };
  acmeId: string;
  call: ReturnType<typeof caller>;
  director: string;
  manager: string;
  superAdmin: string;
  client: string;
  northwind: string;
  blueDune: string;
  /** User ids by the part of their email before the @. */
  ids: Record<string, string>;
  contactsOf: (cookie: string) => Promise<Contact[]>;
  open: (cookie: string, body: object) => ReturnType<ReturnType<typeof caller>>;
  listOf: (cookie: string) => Promise<Summary[]>;
  sendAs: (cookie: string, chatId: string) => ReturnType<ReturnType<typeof caller>>;
}

/** Acme's staff and Northwind's owner signed in, for the file's tests. */
export function messagingPeople(): MessagingPeople {
  const people = { ids: {} } as MessagingPeople;
  beforeAll(async () => {
    const testApp = await startTestApp();
    people.testApp = testApp;
    people.owner = createDb(testApp.database.ownerUrl, 1);
    people.acmeId = await agencyIdOf(testApp.app, "acme");
    people.call = caller(testApp.app);
    people.director = await signIn(testApp.app, "acme");
    people.manager = await signInAs(testApp.app, "account_manager");
    people.superAdmin = await signInAs(testApp.app, "super_admin");
    people.client = await signInAs(testApp.app, "client");
    const [accounts, staff] = await withTenant(people.owner.db, people.acmeId, (tx) =>
      Promise.all([tx.select().from(clientAccounts), tx.select().from(users)]),
    );
    people.northwind = accounts.find((a) => a.name === "Northwind Trading")!.id;
    people.blueDune = accounts.find((a) => a.name === "Blue Dune Cafe")!.id;
    for (const person of staff) people.ids[person.email.split("@")[0]!] = person.id;
  }, 120_000);
  afterAll(async () => {
    await people.owner?.pool.end();
    await people.testApp?.close();
  });

  people.contactsOf = async (cookie) =>
    (await people.call(cookie, "GET", "/api/messages/contacts")).json().items;
  people.open = (cookie, body) => people.call(cookie, "POST", "/api/messages/chats", body);
  people.listOf = async (cookie) =>
    (await people.call(cookie, "GET", "/api/messages/chats")).json().items;
  people.sendAs = (cookie, chatId) =>
    people.call(cookie, "POST", `/api/messages/chats/${chatId}/messages`, {
      body: "Hello",
      replyToId: null,
      link: null,
      clientRef: crypto.randomUUID(),
    });
  return people;
}
