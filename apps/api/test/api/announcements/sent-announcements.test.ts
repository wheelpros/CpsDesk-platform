import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { ManagedAnnouncement } from "@cpsdesk/contracts";
import { caller, signInAs } from "../support/people";
import { startTestApp, type TestApp } from "../support/test-app";
import type { MemoryObjectStore } from "../support/memory-object-store";
import { announcement, putPicture } from "./announcement-fixtures";

let testApp: TestApp;
let call: ReturnType<typeof caller>;
let director: string;
let admin: string;
let manager: string;
let client: string;

beforeAll(async () => {
  testApp = await startTestApp();
  call = caller(testApp.app);
  [director, admin, manager, client] = await Promise.all([
    signInAs(testApp.app, "director"),
    signInAs(testApp.app, "admin"),
    signInAs(testApp.app, "account_manager"),
    signInAs(testApp.app, "client"),
  ]);
  const { id } = (await call(admin, "GET", "/api/auth/me")).json();
  const granted = await call(director, "PUT", `/api/settings/permissions/people/${id}`, {
    changes: [{ permission: "announcements.send", allowed: true }],
  });
  expect(granted.statusCode).toBe(200);
}, 120_000);

afterAll(async () => {
  await testApp?.close();
});

const SENT = "/api/announcements/sent";
const REMOVE = { confirm: "DELETE" };
const CHANGED = { title: "Office open after all", body: "See you then.", eventDate: null };
const EDIT = { ...CHANGED, version: 1 };

async function send(cookie: string, extra: object = {}): Promise<string> {
  const sent = await call(cookie, "POST", "/api/announcements", announcement(extra));
  expect(sent.statusCode).toBe(201);
  return sent.json().id;
}
async function listed(cookie: string, id: string): Promise<ManagedAnnouncement | undefined> {
  const page = await call(cookie, "GET", SENT);
  expect(page.statusCode).toBe(200);
  return page.json().items.find((item: ManagedAnnouncement) => item.id === id);
}
const inbox = async (cookie: string) => (await call(cookie, "GET", "/api/notifications")).json();
const noticeOf = async (cookie: string, id: string) =>
  (await inbox(cookie)).items.find((item: { target: { id: string } }) => item.target.id === id);

describe("the Sent list", () => {
  it("shows senders their own and the Director everyone's, newest first", async () => {
    const before = (await call(admin, "GET", SENT)).json().total;
    const theirs = await send(director);
    const mine = await send(admin, { audience: "team", email: true });

    expect(await listed(admin, mine)).toMatchObject({
      audience: "team",
      emailed: true,
      editedAt: null,
      recipients: expect.any(Number),
    });
    expect((await listed(admin, mine))!.recipients).toBeGreaterThan(0);
    expect(await listed(admin, theirs)).toBeUndefined();
    expect((await call(admin, "GET", SENT)).json().total).toBe(before + 1);

    const all = (await call(director, "GET", SENT)).json();
    expect(all.items.slice(0, 2).map((item: ManagedAnnouncement) => item.id)).toEqual([
      mine,
      theirs,
    ]);
    // The Director can open one sent by, and to, other people.
    const toClients = await send(admin);
    expect((await call(director, "GET", `/api/announcements/${toClients}`)).statusCode).toBe(200);
  });

  it("is closed to people who can't send", async () => {
    const id = await send(director);
    for (const cookie of [manager, client]) {
      const tries = await Promise.all([
        call(cookie, "GET", SENT),
        call(cookie, "PATCH", `${SENT}/${id}`, EDIT),
        call(cookie, "DELETE", `${SENT}/${id}/image`),
        call(cookie, "DELETE", `${SENT}/${id}`, REMOVE),
      ]);
      expect(tries.map((res) => res.statusCode)).toEqual([403, 403, 403, 403]);
    }
  });

  it("answers a sender 404 for someone else's, and for ids that name nothing", async () => {
    const theirs = await send(director);
    for (const id of [theirs, crypto.randomUUID(), "not-an-id"]) {
      expect((await call(admin, "PATCH", `${SENT}/${id}`, EDIT)).statusCode).toBe(404);
      expect((await putPicture(testApp, admin, `${SENT}/${id}/image`)).statusCode).toBe(404);
      expect((await call(admin, "DELETE", `${SENT}/${id}/image`)).statusCode).toBe(404);
      expect((await call(admin, "DELETE", `${SENT}/${id}`, REMOVE)).statusCode).toBe(404);
    }
    expect(await listed(director, theirs)).toMatchObject({ editedAt: null });
  });
});

describe("editing a sent announcement", () => {
  it("changes the notice people have and marks it, alerting nobody again", async () => {
    const id = await send(admin);
    const before = await noticeOf(client, id);
    await call(client, "POST", `/api/notifications/${before.id}/read`);
    const { unread, total } = await inbox(client);
    const mails = testApp.mail.sent.length;

    const edited = await call(admin, "PATCH", `${SENT}/${id}`, EDIT);
    expect(edited.statusCode).toBe(200);
    expect(edited.json()).toMatchObject({ ...CHANGED, editedAt: expect.any(String) });

    const after = await noticeOf(client, id);
    expect(after).toMatchObject({
      id: before.id,
      read: true,
      createdAt: before.createdAt,
      params: { title: CHANGED.title, edited: 1 },
    });
    expect(await inbox(client)).toMatchObject({ unread, total });
    await testApp.mailSettled();
    expect(testApp.mail.sent).toHaveLength(mails);
    expect((await call(client, "GET", `/api/announcements/${id}`)).json()).toMatchObject({
      ...CHANGED,
      editedAt: expect.any(String),
    });
  });

  it("isn't an edit when nothing changed", async () => {
    const id = await send(admin);
    const { title, body, eventDate } = announcement();
    const same = await call(admin, "PATCH", `${SENT}/${id}`, {
      title,
      body,
      eventDate,
      version: 1,
    });
    expect(same.json().editedAt).toBeNull();
    expect((await noticeOf(client, id)).params).toEqual({ title });
  });

  it("refuses an empty title and doesn't accept a new audience", async () => {
    const id = await send(admin);
    const url = `${SENT}/${id}`;
    expect((await call(admin, "PATCH", url, { ...EDIT, title: " " })).statusCode).toBe(400);
    await call(admin, "PATCH", url, { ...EDIT, audience: "team" });
    expect(await listed(admin, id)).toMatchObject({ audience: "clients" });
  });

  it("adds, replaces and removes the picture under a fresh address, erasing the old file", async () => {
    const id = await send(admin);
    const url = `${SENT}/${id}/image`;
    const files = () => (testApp.store as MemoryObjectStore).objects.size;
    const start = files();
    const added = (await putPicture(testApp, admin, url)).json();
    const replaced = (await putPicture(testApp, director, url)).json();
    expect(added.imageUrl).toContain(`/api/announcements/${id}/image?v=`);
    expect(replaced.imageUrl).not.toBe(added.imageUrl);
    expect(files()).toBe(start + 1);
    const picture = await call(client, "GET", replaced.imageUrl);
    expect(picture.headers["content-type"]).toBe("image/webp");

    expect((await call(admin, "DELETE", url)).json()).toMatchObject({ imageUrl: null });
    expect(files()).toBe(start);
    expect((await call(client, "GET", `/api/announcements/${id}/image`)).statusCode).toBe(404);
  });
});

describe("deleting a sent announcement", () => {
  it("takes the notice and picture with it, so unread counts drop", async () => {
    const files = () => (testApp.store as MemoryObjectStore).objects.size;
    const start = files();
    const id = await send(admin);
    await putPicture(testApp, admin, `${SENT}/${id}/image`);
    const { unread } = await inbox(client);
    expect((await call(admin, "DELETE", `${SENT}/${id}`, {})).statusCode).toBe(400);
    expect((await call(admin, "DELETE", `${SENT}/${id}`, REMOVE)).statusCode).toBe(204);

    expect((await inbox(client)).unread).toBe(unread - 1);
    expect(await noticeOf(client, id)).toBeUndefined();
    expect((await call(client, "GET", `/api/announcements/${id}`)).statusCode).toBe(404);
    expect(await listed(director, id)).toBeUndefined();
    expect(files()).toBe(start);
    expect((await call(admin, "DELETE", `${SENT}/${id}`, REMOVE)).statusCode).toBe(404);
  });

  it("is kept in Tracking under its title, as is an edit", async () => {
    const id = await send(admin);
    await call(director, "PATCH", `${SENT}/${id}`, EDIT);
    await call(director, "DELETE", `${SENT}/${id}`, REMOVE);
    const { items } = (await call(director, "GET", "/api/audit-events?area=announcements")).json();
    const about = items.filter((e: { target: { label: string } }) => e.target.label);
    expect(about.slice(0, 2)).toMatchObject([
      { action: "announcement.deleted", target: { label: CHANGED.title } },
      { action: "announcement.updated" },
    ]);
  });
});
