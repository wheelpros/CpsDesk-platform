import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { ManagedAnnouncementDetail } from "@cpsdesk/contracts";
import {
  announcementRecipients,
  announcements,
  asc,
  auditEvents,
  eq,
  withTenant,
  type Db,
} from "@cpsdesk/db";
import { DB } from "../../../src/core/database/database.module";
import { agencyIdOf, caller, signInAs } from "../support/people";
import { startTestApp, type TestApp } from "../support/test-app";
import { announcement } from "./announcement-fixtures";

type Role = "director" | "admin" | "account_manager" | "client";

let testApp: TestApp;
let call: ReturnType<typeof caller>;
const cookies = {} as Record<Role, string>;
const ids = {} as Record<Role, string>;
let db: Db;
let agencyId: string;

const SENT = "/api/announcements/sent";
const TEXT = { title: "Office closed", body: "See you on Sunday.", eventDate: null };

beforeAll(async () => {
  testApp = await startTestApp();
  call = caller(testApp.app);
  db = testApp.app.get<Db>(DB);
  agencyId = await agencyIdOf(testApp.app, "acme");
  for (const role of ["director", "admin", "account_manager", "client"] as const) {
    cookies[role] = await signInAs(testApp.app, role);
    ids[role] = (await call(cookies[role], "GET", "/api/auth/me")).json().id;
  }
  const granted = await call(
    cookies.director,
    "PUT",
    `/api/settings/permissions/people/${ids.admin}`,
    { changes: [{ permission: "announcements.send", allowed: true }] },
  );
  expect(granted.statusCode).toBe(200);
}, 120_000);

afterAll(async () => {
  await testApp?.close();
});

async function sendTo(people: string[] | "everyone", extra: object = {}): Promise<string> {
  const everyone = people === "everyone";
  const sent = await call(
    cookies.director,
    "POST",
    "/api/announcements",
    announcement({
      ...TEXT,
      audience: "team",
      everyone,
      recipientIds: everyone ? [] : people,
      ...extra,
    }),
  );
  expect(sent.statusCode).toBe(201);
  return sent.json().id;
}

const detail = async (id: string): Promise<ManagedAnnouncementDetail> =>
  (await call(cookies.director, "GET", `${SENT}/${id}`)).json();
const peopleOf = async (id: string) => (await detail(id)).people.map((person) => person.id).sort();
const change = (id: string, version: number, recipientIds: string[] | "everyone", text = TEXT) =>
  call(cookies.director, "PATCH", `${SENT}/${id}`, {
    ...text,
    version,
    recipients:
      recipientIds === "everyone"
        ? { everyone: true, recipientIds: [] }
        : { everyone: false, recipientIds },
  });
const noticesOf = async (role: Role, id: string) =>
  (await call(cookies[role], "GET", "/api/notifications"))
    .json()
    .items.filter((item: { target: { id: string } }) => item.target.id === id);
const opens = async (role: Role, id: string) =>
  (await call(cookies[role], "GET", `/api/announcements/${id}`)).statusCode;

describe("who a sent announcement went to", () => {
  it("is shown to whoever manages it, and never to its recipients", async () => {
    const id = await sendTo([ids.admin]);
    const shown = await detail(id);
    expect(shown).toMatchObject({ everyone: false, peopleComplete: true, version: 1 });
    expect(shown.people.map((person) => person.id)).toEqual([ids.admin]);
    const addable = shown.addable.map((person) => person.id);
    expect(addable).toContain(ids.account_manager);
    expect(addable).not.toContain(ids.director);

    const opened = (await call(cookies.admin, "GET", `/api/announcements/${id}`)).json();
    expect(opened.canManage).toBe(false);
    expect(opened).not.toHaveProperty("people");
    expect(opened).not.toHaveProperty("recipients");
    // The Administrator may send announcements, but this one isn't theirs.
    expect((await call(cookies.admin, "GET", `${SENT}/${id}`)).statusCode).toBe(404);
    expect((await call(cookies.client, "GET", `${SENT}/${id}`)).statusCode).toBe(403);
    const own = (await call(cookies.director, "GET", `/api/announcements/${id}`)).json();
    expect(own.canManage).toBe(true);
  });

  it("names client companies, not their owners", async () => {
    const id = await sendTo("everyone", { audience: "clients" });
    const options = (
      await call(cookies.director, "GET", "/api/announcements/recipients?audience=clients")
    ).json().items;
    const shown = await detail(id);
    expect(shown.everyone).toBe(true);
    expect(shown.people).toEqual(options);
    expect(shown.addable).toEqual([]);
  });
});

describe("changing who has it", () => {
  it("alerts someone added once, by email too, and nobody else", async () => {
    const id = await sendTo([ids.admin], { email: true });
    await testApp.mailSettled();
    const mails = testApp.mail.sent.length;

    const saved = await change(id, 1, [ids.admin, ids.account_manager]);
    expect(saved.statusCode).toBe(200);
    // Its text is the same, so nobody sees it as edited.
    expect(saved.json()).toMatchObject({ recipients: 2, version: 2, editedAt: null });
    expect(await noticesOf("account_manager", id)).toHaveLength(1);
    expect(await noticesOf("admin", id)).toHaveLength(1);
    await testApp.mailSettled();
    expect(testApp.mail.sent.slice(mails).map((mail) => mail.to)).toEqual([
      "account-manager@acme.test",
    ]);

    // The same save again, as after a lost reply: accepted, and it does nothing.
    const again = await change(id, 1, [ids.admin, ids.account_manager]);
    expect(again.statusCode).toBe(200);
    expect(again.json()).toMatchObject({ recipients: 2, version: 2 });
    await testApp.mailSettled();
    expect(testApp.mail.sent).toHaveLength(mails + 1);
    expect(await noticesOf("account_manager", id)).toHaveLength(1);
  });

  it("takes it from someone removed, who can't open it any more", async () => {
    const id = await sendTo([ids.admin, ids.account_manager]);
    expect(await opens("account_manager", id)).toBe(200);
    expect((await change(id, 1, [ids.admin])).json()).toMatchObject({ recipients: 1 });
    expect(await opens("account_manager", id)).toBe(404);
    expect(await noticesOf("account_manager", id)).toEqual([]);
    expect(await opens("admin", id)).toBe(200);
    expect(await peopleOf(id)).toEqual([ids.admin]);
  });

  it("widens to everyone, and counts who was added and removed in Tracking", async () => {
    const id = await sendTo([ids.admin]);
    const { addable } = await detail(id);
    expect((await change(id, 1, "everyone")).statusCode).toBe(200);
    expect(await detail(id)).toMatchObject({
      everyone: true,
      addable: [],
      recipients: addable.length + 1,
    });
    await change(id, 2, [ids.account_manager]);
    expect(await detail(id)).toMatchObject({ everyone: false, recipients: 1 });
    const events = await withTenant(db, agencyId, (tx) =>
      tx
        .select()
        .from(auditEvents)
        .where(eq(auditEvents.targetId, id))
        .orderBy(asc(auditEvents.createdAt)),
    );
    expect(events.slice(1).map((event) => event.after)).toMatchObject([
      { recipientsAdded: addable.length },
      { recipientsRemoved: addable.length },
    ]);
  });

  it("doesn't add people who joined since to one sent to everyone", async () => {
    const id = await sendTo("everyone");
    await forget(id, ids.account_manager);
    const { addable } = await detail(id);
    expect(addable.map((person) => person.id)).toEqual([ids.account_manager]);
    const saved = await change(id, 1, "everyone", { ...TEXT, title: "Closed on Sunday" });
    expect(saved.json()).toMatchObject({ title: "Closed on Sunday", version: 2 });
    expect(await peopleOf(id)).not.toContain(ids.account_manager);
  });

  it("keeps people an incomplete list has lost", async () => {
    const id = await sendTo([ids.admin, ids.account_manager]);
    await forget(id, ids.account_manager);
    expect((await detail(id)).peopleComplete).toBe(false);
    await change(id, 1, [ids.admin], { ...TEXT, title: "Corrected" });
    expect(await opens("account_manager", id)).toBe(200);
    expect((await detail(id)).recipients).toBe(2);
  });

  it("refuses an edit made on an older copy, and one of two saved together", async () => {
    const id = await sendTo([ids.admin]);
    await change(id, 1, [ids.admin], { ...TEXT, title: "First" });
    const stale = await change(id, 1, [ids.account_manager], { ...TEXT, title: "Second" });
    expect(stale.statusCode).toBe(409);
    expect(stale.json().error.code).toBe("announcement_changed");
    expect(await peopleOf(id)).toEqual([ids.admin]);

    const both = await Promise.all([
      change(id, 2, [ids.admin, ids.account_manager], { ...TEXT, title: "One" }),
      change(id, 2, [ids.account_manager], { ...TEXT, title: "Other" }),
    ]);
    expect(both.map((res) => res.statusCode).sort()).toEqual([200, 409]);
    expect(await noticesOf("account_manager", id)).toHaveLength(1);
  });

  it("refuses nobody, its sender, and people outside its audience", async () => {
    const id = await sendTo([ids.admin]);
    expect((await change(id, 1, [])).statusCode).toBe(400);
    for (const outsider of [ids.director, ids.client, crypto.randomUUID()]) {
      const tried = await change(id, 1, [ids.admin, outsider]);
      expect(tried.statusCode).toBe(400);
      expect(tried.json().error.code).toBe("recipient_unavailable");
    }
    expect(await detail(id)).toMatchObject({ version: 1, recipients: 1 });
  });
});

/** Leaves the person's notice, but not their place on the list, as an upgrade can. */
async function forget(id: string, userId: string) {
  await withTenant(db, agencyId, async (tx) => {
    const rows = await tx
      .select()
      .from(announcementRecipients)
      .where(eq(announcementRecipients.announcementId, id));
    const row = rows.find((recipient) => recipient.userId === userId);
    await tx.delete(announcementRecipients).where(eq(announcementRecipients.id, row!.id));
    await tx
      .update(announcements)
      .set({ recipientsComplete: false })
      .where(eq(announcements.id, id));
  });
}
