import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { DEMO_PASSWORD } from "@cpsdesk/db";
import { NotificationRecorder } from "../../../src/modules/notifications/record/notification-recorder";
import { agencyIdOf, caller, signInAs } from "../support/people";
import { signIn, startTestApp, type TestApp } from "../support/test-app";

let testApp: TestApp;
let call: ReturnType<typeof caller>;
let agencyId: string;
let director: string;
let directorId: string;
let client: string;
let clientId: string;
let teammateId: string;

beforeAll(async () => {
  testApp = await startTestApp();
  call = caller(testApp.app);
  agencyId = await agencyIdOf(testApp.app, "acme");
  director = await signInAs(testApp.app, "director");
  client = await signInAs(testApp.app, "client");
  const teammate = await signIn(testApp.app, "acme", DEMO_PASSWORD, "teammate@acme.test");
  const idOf = async (cookie: string) =>
    (await call(cookie, "GET", "/api/auth/me")).json().id as string;
  [directorId, clientId, teammateId] = await Promise.all([
    idOf(director),
    idOf(client),
    idOf(teammate),
  ]);
}, 120_000);

afterAll(async () => {
  await testApp?.close();
});

const recorder = () => testApp.app.get(NotificationRecorder);

function formAnswered(
  recipientIds: string[],
  extra: { groupKey?: string; actorUserId?: string } = {},
) {
  return recorder().notify(agencyId, {
    type: "forms.answered",
    targetId: crypto.randomUUID(),
    params: { title: "Brand questions", actor: "Northwind Owner" },
    recipientIds,
    ...extra,
  });
}

const inbox = async (cookie: string, query = "") =>
  (await call(cookie, "GET", `/api/notifications${query}`)).json();

describe("recording a notification", () => {
  it("reaches staff and the client's owner, never the actor or a teammate", async () => {
    const got = await formAnswered([directorId, clientId, teammateId, directorId], {
      actorUserId: clientId,
    });
    expect(got).toEqual([directorId]);
  });

  it("only reaches the side that gets its category", async () => {
    const got = await recorder().notify(agencyId, {
      type: "leads.new",
      targetId: crypto.randomUUID(),
      params: { inquiry: "Website", name: "Sam" },
      recipientIds: [directorId, clientId],
    });
    expect(got).toEqual([directorId]);
  });

  it("merges repeats on one target while unread", async () => {
    const groupKey = `forms.answered:${crypto.randomUUID()}`;
    await formAnswered([directorId], { groupKey });
    await formAnswered([directorId], { groupKey });
    const merged = (await inbox(director, "?category=forms")).items[0];
    expect(merged).toMatchObject({ count: 2, read: false });

    await call(director, "POST", `/api/notifications/${merged.id}/read`);
    await formAnswered([directorId], { groupKey });
    const [fresh, old] = (await inbox(director, "?category=forms")).items;
    expect([fresh.count, old.id]).toEqual([1, merged.id]);
  });
});

describe("the inbox", () => {
  it("pages the person's own notices, newest first, with the unread count", async () => {
    await formAnswered([clientId]);
    const page = await inbox(client);
    expect(page).toMatchObject({ page: 1, pageSize: 10 });
    expect(page.items[0]).toMatchObject({
      type: "forms.answered",
      category: "forms",
      target: { type: "form" },
      params: { title: "Brand questions" },
      read: false,
      gone: false,
    });
    expect(page.unread).toBe(page.items.filter((i: { read: boolean }) => !i.read).length);
  });

  it("reads, unreads and reads everything, and the badge follows", async () => {
    await formAnswered([clientId]);
    const badge = async () =>
      (await call(client, "GET", "/api/shell/counts")).json().notifications as number;
    const [first] = (await inbox(client, "?status=unread")).items;
    const before = await badge();

    expect((await call(client, "POST", `/api/notifications/${first.id}/read`)).statusCode).toBe(
      204,
    );
    expect(await badge()).toBe(before - 1);
    await call(client, "POST", `/api/notifications/${first.id}/unread`);
    expect(await badge()).toBe(before);

    await call(client, "POST", "/api/notifications/read-all", {});
    expect(await badge()).toBe(0);
    expect((await inbox(client, "?status=unread")).items).toEqual([]);
  });

  it("reads all in one category only", async () => {
    await formAnswered([directorId]);
    await recorder().notify(agencyId, {
      type: "leads.new",
      targetId: crypto.randomUUID(),
      params: { inquiry: "Website", name: "Sam" },
      recipientIds: [directorId],
    });
    await call(director, "POST", "/api/notifications/read-all", { category: "forms" });
    const unread = (await inbox(director, "?status=unread")).items;
    expect(unread.map((i: { category: string }) => i.category)).toContain("leads");
    expect(unread.map((i: { category: string }) => i.category)).not.toContain("forms");
  });

  it("marks notices whose target was deleted", async () => {
    const targetId = crypto.randomUUID();
    await recorder().notify(agencyId, {
      type: "forms.released",
      targetId,
      params: { title: "Old form" },
      recipientIds: [clientId],
    });
    await recorder().targetGone(agencyId, "forms.released", targetId);
    const item = (await inbox(client)).items.find(
      (i: { target: { id: string } }) => i.target.id === targetId,
    );
    expect(item.gone).toBe(true);
  });

  it("is the same 404 for someone else's notice and a malformed id", async () => {
    await formAnswered([directorId]);
    const [theirs] = (await inbox(director)).items;
    const tries = await Promise.all([
      call(client, "POST", `/api/notifications/${theirs.id}/read`),
      call(client, "POST", "/api/notifications/not-an-id/read"),
    ]);
    expect(tries.map((res) => res.statusCode)).toEqual([404, 404]);
  });

  it("isn't for a client company's teammates", async () => {
    const teammate = await signIn(testApp.app, "acme", DEMO_PASSWORD, "teammate@acme.test");
    expect((await call(teammate, "GET", "/api/notifications")).statusCode).toBe(403);
    const counts = (await call(teammate, "GET", "/api/shell/counts")).json();
    expect(counts.notifications).toBeUndefined();
  });
});
