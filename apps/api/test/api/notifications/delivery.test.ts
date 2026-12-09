import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { notifications, sql, withTenant, type Db } from "@cpsdesk/db";
import { DB } from "../../../src/core/database/database.module";
import { RetentionService } from "../../../src/modules/notifications/retention/retention.service";
import { openEventStream, type EventStream } from "../support/event-stream";
import { recorderOf } from "../support/notifications";
import { agencyIdOf, caller, signInAs } from "../support/people";
import { startTestApp, type TestApp } from "../support/test-app";

let testApp: TestApp;
let baseUrl: string;
let call: ReturnType<typeof caller>;
let agencyId: string;
let director: string;
let directorId: string;
let client: string;
let clientId: string;
const streams: EventStream[] = [];

const browser = (name: string) => ({
  endpoint: `https://push.example.test/${name}`,
  keys: { p256dh: `p256dh-${name}`, auth: `auth-${name}` },
});

beforeAll(async () => {
  testApp = await startTestApp();
  await testApp.app.listen(0, "127.0.0.1");
  baseUrl = await testApp.app.getUrl();
  call = caller(testApp.app);
  agencyId = await agencyIdOf(testApp.app, "acme");
  director = await signInAs(testApp.app, "director");
  client = await signInAs(testApp.app, "client");
  directorId = (await call(director, "GET", "/api/auth/me")).json().id;
  clientId = (await call(client, "GET", "/api/auth/me")).json().id;
}, 120_000);

afterAll(async () => {
  for (const stream of streams) stream.close();
  await testApp?.close();
});

const formReleased = (recipientIds: string[], title = "Brand questions") =>
  recorderOf(testApp.app).notify(agencyId, {
    type: "forms.released",
    targetId: crypto.randomUUID(),
    params: { title },
    recipientIds,
  });

type Changed = { type: string; unread: number; arrived: boolean };

describe("delivering a notification", () => {
  it("updates the badge on every open tab, and again when it is read", async () => {
    const tab = await openEventStream(baseUrl, "/api/live/stream", director);
    streams.push(tab);
    await recorderOf(testApp.app).notify(agencyId, {
      type: "leads.new",
      targetId: crypto.randomUUID(),
      params: { inquiry: "Website", name: "Sam", inquiryId: crypto.randomUUID() },
      recipientIds: [directorId],
    });
    const arrived = await tab.next<Changed>((e) => e.type === "notifications.changed");
    expect(arrived).toMatchObject({ arrived: true, unread: expect.any(Number) });

    await call(director, "POST", "/api/notifications/read-all", {});
    const read = await tab.next<Changed>((e) => e.type === "notifications.changed" && !e.arrived);
    expect(read.unread).toBe(0);
  });

  it("pushes to someone away who wants the category, in their language", async () => {
    const { endpoint } = browser("owner");
    await call(client, "PUT", "/api/push/subscription", browser("owner"));
    await formReleased([clientId], "Welcome pack");
    await vi.waitFor(() => expect(testApp.push.to(endpoint)).toHaveLength(1));
    const { payload } = testApp.push.to(endpoint)[0]!;
    expect(payload.body).toContain("Welcome pack");
    expect(payload.url).toMatch(/^\/notifications\?open=[0-9a-f-]{36}$/);
  });

  it("doesn't push a category the person turned off", async () => {
    const { endpoint } = browser("quiet-owner");
    await call(client, "PUT", "/api/push/subscription", browser("quiet-owner"));
    await call(client, "PUT", "/api/notifications/preferences", {
      categories: [{ category: "forms", email: true, push: false }],
      sound: true,
    });
    await formReleased([clientId], "Not pushed");
    await formReleased([directorId], "Something else");
    await new Promise((resolve) => setTimeout(resolve, 300));
    expect(testApp.push.to(endpoint).map((p) => p.payload.body)).not.toContainEqual(
      expect.stringContaining("Not pushed"),
    );
  });
});

describe("retention", () => {
  it("removes read notices after 90 days and every notice after a year", async () => {
    const db = testApp.app.get<Db>(DB);
    const insert = (createdDaysAgo: number, readDaysAgo: number | null) =>
      withTenant(db, agencyId, (tx) =>
        tx
          .insert(notifications)
          .values({
            agencyId,
            userId: directorId,
            type: "forms.released",
            category: "forms",
            targetType: "form",
            targetId: crypto.randomUUID(),
            params: { title: "Old" },
            createdAt: sql`now() - make_interval(days => ${createdDaysAgo})`,
            readAt:
              readDaysAgo === null ? null : sql`now() - make_interval(days => ${readDaysAgo})`,
          })
          .returning({ id: notifications.id }),
      );
    const kept = [await insert(100, null), await insert(100, 30)];
    const removed = [await insert(100, 91), await insert(400, null)];

    await testApp.app.get(RetentionService).run();

    const left = await withTenant(db, agencyId, (tx) =>
      tx.select({ id: notifications.id }).from(notifications),
    );
    const ids = new Set(left.map((row) => row.id));
    expect(kept.flat().every((row) => ids.has(row.id))).toBe(true);
    expect(removed.flat().some((row) => ids.has(row.id))).toBe(false);
  });
});
