import { afterAll, beforeAll } from "vitest";
import { createDb, eq, users, withTenant, type Db } from "@cpsdesk/db";
import { agencyIdOf, caller, signInAs } from "../../support/people";
import { signIn, startTestApp, type TestApp } from "../../support/test-app";

export type ThreadMessage = {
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

export interface ClientChat {
  testApp: TestApp;
  owner: { db: Db; pool: { end: () => Promise<void> } };
  acmeId: string;
  call: ReturnType<typeof caller>;
  director: string;
  manager: string;
  client: string;
  chatId: string;
  url: (path?: string) => string;
  send: (cookie: string, body: string, extra?: object) => ReturnType<ReturnType<typeof caller>>;
  pageOf: (cookie: string) => Promise<ThreadMessage[]>;
}

/**
 * Northwind's owner in a chat with their account manager, for the file's
 * tests: filled in before they run, closed after.
 */
export function clientChatWithManager(): ClientChat {
  const chat = {} as ClientChat;
  beforeAll(async () => {
    chat.testApp = await startTestApp();
    chat.owner = createDb(chat.testApp.database.ownerUrl, 1);
    chat.acmeId = await agencyIdOf(chat.testApp.app, "acme");
    chat.call = caller(chat.testApp.app);
    chat.director = await signIn(chat.testApp.app, "acme");
    chat.manager = await signInAs(chat.testApp.app, "account_manager");
    chat.client = await signInAs(chat.testApp.app, "client");
    const [sara] = await withTenant(chat.owner.db, chat.acmeId, (tx) =>
      tx.select().from(users).where(eq(users.email, "account-manager@acme.test")),
    );
    const opened = await chat.call(chat.client, "POST", "/api/messages/chats", {
      kind: "person",
      userId: sara!.id,
    });
    chat.chatId = opened.json().id;
  }, 120_000);
  afterAll(async () => {
    await chat.owner?.pool.end();
    await chat.testApp?.close();
  });

  chat.url = (path = "") => `/api/messages/chats/${chat.chatId}${path}`;
  chat.send = (cookie, body, extra = {}) =>
    chat.call(cookie, "POST", chat.url("/messages"), {
      body,
      replyToId: null,
      link: null,
      clientRef: crypto.randomUUID(),
      ...extra,
    });
  chat.pageOf = async (cookie) => (await chat.call(cookie, "GET", chat.url())).json().items;
  return chat;
}
