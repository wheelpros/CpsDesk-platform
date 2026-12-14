import { randomUUID } from "node:crypto";
import { NotificationWritesRepository } from "../../../src/modules/notifications/record/notification-writes.repository";
import { it, expect, afterAll, beforeAll } from "vitest";
import { DB } from "../../../src/core/database/database.module";
import {
  StaffAccessService,
  type StaffConnection,
} from "../../../src/modules/connected-apps/access/staff-access.service";
import { ScheduleService } from "../../../src/modules/meetings/schedule/schedule.service";
import { ScheduleRepository } from "../../../src/modules/meetings/schedule/schedule.repository";
import { MeetingReads } from "../../../src/modules/meetings/schedule/meetings.mcp";
import { MetadataService } from "../../../src/modules/notifications/inbox/metadata.service";
import { MetadataRepository } from "../../../src/modules/notifications/inbox/metadata.repository";
import { NotificationReads } from "../../../src/modules/notifications/inbox/notifications.mcp";
import { SummaryRead } from "../../../src/modules/dashboard/my-work/summary.mcp";
import { agencyIdOf, caller, signInAs } from "../support/people";
import { startTestApp, signIn, type TestApp } from "../support/test-app";
let portal: TestApp;
let connection: StaffConnection;
let meetings: MeetingReads;
let notifications: NotificationReads;
let summary: SummaryRead;
const applicationId = "cpsdesk-chatgpt";
const allowed = {
  list_meetings: ["clients.view_all"],
  list_my_notifications: [],
  get_my_work_summary: [],
} as const;
beforeAll(async () => {
  portal = await startTestApp({ redis: true, pilot: true });
  const { app } = portal;
  const identity = {
    agencyId: await agencyIdOf(app, "demo"),
    userId: (await caller(app, "demo")(await signIn(app, "demo"), "GET", "/api/auth/me")).json().id,
  };
  const policy = { enabled: true, applicationId, allowed };
  const access = app.get(StaffAccessService);
  connection = {
    ...identity,
    policy,
    consent: await access.approve(identity, policy, { applicationId, approved: allowed }),
  };
  const schedule = new ScheduleService(new ScheduleRepository(app.get(DB)));
  const inbox = new MetadataService(new MetadataRepository(app.get(DB)));
  meetings = new MeetingReads(access, schedule);
  notifications = new NotificationReads(access, inbox);
  summary = new SummaryRead(access, schedule, inbox);
}, 120000);
afterAll(async () => portal?.close());
it("checks each contributor independently", async () => {
  const agency = { id: connection.agencyId, timeZone: "Asia/Riyadh" };
  expect(await summary.get(connection, {}, agency)).toMatchObject({
    meetingsToday: expect.any(Number),
    unreadNotifications: expect.any(Number),
  });
  const restricted = {
    ...connection,
    consent: { ...connection.consent, approved: { get_my_work_summary: [] } },
  };
  expect(await summary.get(restricted, {}, agency)).toEqual({ day: expect.any(String) });
  for (const reader of [meetings, notifications]) {
    expect(await reader.list(connection, {})).toMatchObject({ pageSize: 10 });
    await expect(reader.list(restricted, {})).rejects.toMatchObject({ status: 403 });
    const foreign = { ...connection, agencyId: await agencyIdOf(portal.app, "beta") };
    await expect(reader.list(foreign, {})).rejects.toMatchObject({ status: 403 });
  }
});

it("returns only schedule fields and respects a single contributor approval", async () => {
  const { app } = portal;
  const own = await caller(app, "demo")(await signIn(app, "demo"), "GET", "/api/meetings/upcoming");
  const foreign = await caller(app, "beta")(
    await signIn(app, "beta"),
    "GET",
    "/api/meetings/upcoming",
  );
  const page = await meetings.list(connection, {});
  expect(page.items.length).toBeGreaterThan(0);
  const limited = {
    ...connection,
    consent: { ...connection.consent, approved: { list_meetings: [] } },
  };
  expect((await meetings.list(limited, {})).items).toHaveLength(0);
  const ids = (response: typeof own) => response.json().items.map((row: { id: string }) => row.id);
  for (const item of page.items) {
    expect(ids(own)).toContain(item.id);
    expect(ids(foreign)).not.toContain(item.id);
    expect(Object.keys(item).sort()).toEqual(["durationMinutes", "id", "startsAt", "status"]);
  }
  const approved = { get_my_work_summary: [], list_my_notifications: [] };
  const restricted = { ...connection, consent: { ...connection.consent, approved } };
  expect(
    await summary.get(restricted, {}, { id: connection.agencyId, timeZone: "Asia/Riyadh" }),
  ).toEqual({ day: expect.any(String), unreadNotifications: expect.any(Number) });
});

it("reads only the recipient's approved metadata and leaves the notice unread", async () => {
  const { app } = portal;
  const colleague = await signInAs(app, "account_manager", "demo");
  const other = (await caller(app, "demo")(colleague, "GET", "/api/auth/me")).json().id;
  const writes = app.get(NotificationWritesRepository);
  const { agencyId, userId } = connection;
  const notice = {
    type: "meetings.booked",
    category: "calendar",
    targetType: "meeting",
    targetId: randomUUID(),
    params: { topic: "Private meeting" },
    groupKey: null,
  } as const;
  const recorded = await writes.record(agencyId, [userId, other], ["staff"], notice);
  expect(recorded).toHaveLength(2);
  const [excluded] = await writes.record(agencyId, [userId], ["staff"], {
    ...notice,
    type: "forms.answered",
    category: "forms",
  });
  for (let i = 0; i < 2; i++) {
    const { items } = await notifications.list(connection, {});
    const own = recorded.find((row) => row.userId === userId)!;
    expect(items).toContainEqual({
      id: own.id,
      category: "calendar",
      createdAt: expect.any(String),
      unread: true,
    });
    const ids = items.map((item) => item.id);
    expect(ids).not.toContain(recorded.find((row) => row.userId === other)!.id);
    expect(ids).not.toContain(excluded!.id);
  }
});
