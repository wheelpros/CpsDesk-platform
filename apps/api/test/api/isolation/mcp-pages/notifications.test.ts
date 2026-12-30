import { randomUUID } from "node:crypto";
import { beforeAll, expect, it } from "vitest";
import { notificationPreferencesSchema } from "@cpsdesk/contracts";
import { apply, confirm, prepare, type Send } from "../../support/mcp/changes";
import { inspectProof } from "../../support/mcp/confirmations.repository";
import { discoveredTools } from "../../support/mcp/discovery";
import { pageToolsFixture } from "../../support/mcp/fixture";
import { STALE, allow, read, refused } from "../../support/mcp/page-tools";
import { staffConnection } from "../../support/mcp/staff-reads";
import { staffRecords } from "../../support/mcp/staff-records";
import { caller, signInAs } from "../../support/people";
import { signIn } from "../../support/test-app";

const fixture = pageToolsFixture();
let director: Send;
let own: string;
let foreign: string;

const portal = (cookie: string, host = "demo") =>
  caller(fixture().portal.app, host).bind(null, cookie);
const newest = async (cookie: string, host = "demo") =>
  (await portal(cookie, host)("GET", "/api/notifications")).json().items[0].id as string;
const preferences = async () =>
  notificationPreferencesSchema.parse(await read(director, "get_notification_preferences"));
const areas = ["notifications:read", "notification_settings:write"] as const;

beforeAll(async () => {
  const { app } = fixture().portal;
  await staffRecords(fixture().portal, "demo");
  await staffRecords(fixture().portal, "beta");
  own = await newest(fixture().cookie);
  foreign = await newest(await signIn(app, "beta"), "beta");
  director = await staffConnection(fixture, [...areas]);
});

it("needs its own approval to change settings, and none to read them", async () => {
  const older = await staffConnection(fixture, ["notifications:read", "notifications:write"]);
  const names = (await discoveredTools(older)).map((tool) => tool.name);
  expect(names).toContain("get_notification_preferences");
  expect(names).not.toContain("mark_notification_unread");
  expect(names).not.toContain("set_notification_preferences");
});

it("refuses foreign, missing, malformed and unread notifications alike", async () => {
  const refusals = new Set<string>();
  for (const id of [foreign, randomUUID(), "bad", own])
    refusals.add(await refused(director, "mark_notification_unread", { id }));
  expect([...refusals]).toHaveLength(1);
});

it("marks a read notification unread, once, and records it", async () => {
  const call = portal(fixture().cookie);
  await call("POST", `/api/notifications/${own}/read`);
  const proof = await prepare(director, "mark_notification_unread", { id: own });
  const second = await prepare(director, "mark_notification_unread", { id: own });
  await confirm(director, proof);
  expect((await call("GET", "/api/notifications/" + own)).json().read).toBe(false);
  const { events } = (await inspectProof(fixture().portal, proof.code))!;
  expect(events.map((event) => event.action)).toEqual(["connected_app.change_saved"]);
  expect(await confirm(director, second)).toHaveProperty("result.isError", true);
});

it("changes only the categories given, for this person only", async () => {
  const beta = portal(await signIn(fixture().portal.app, "beta"), "beta");
  const untouched = (await beta("GET", "/api/notifications/preferences")).json();
  const before = await preferences();
  const stale = await prepare(director, "set_notification_preferences", { sound: false });
  const leads = { category: "leads", email: false, push: false };
  await apply(director, "set_notification_preferences", { categories: [leads] });
  const after = await preferences();
  expect(after.sound).toBe(before.sound);
  expect(after.categories).toEqual(
    before.categories.map((row) => (row.category === "leads" ? leads : row)),
  );
  expect(await confirm(director, stale)).toMatchObject({ result: { content: [{ text: STALE }] } });
  expect((await beta("GET", "/api/notifications/preferences")).json()).toEqual(untouched);
});

it("refuses an empty change and categories there are none of", async () => {
  await refused(director, "set_notification_preferences", {});
  const categories = [{ category: "invoices", email: true, push: true }];
  await refused(director, "set_notification_preferences", { categories });
});

it("closes with the Notifications page", async () => {
  const cookie = await signInAs(fixture().portal.app, "super_admin", "demo");
  const { id } = (await portal(cookie)("GET", "/api/auth/me")).json();
  await allow(fixture, id, "pages.notifications", true);
  const send = await staffConnection(fixture, [...areas], cookie);
  const pending = await prepare(send, "set_notification_preferences", { sound: false });
  await allow(fixture, id, "pages.notifications", false);
  expect(await confirm(send, pending)).not.toHaveProperty("result.structuredContent.id");
  const names = (await discoveredTools(send)).map((tool) => tool.name);
  expect(names).not.toContain("get_notification_preferences");
  expect(names).not.toContain("set_notification_preferences");
});
