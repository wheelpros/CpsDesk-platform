import { beforeAll, expect, it } from "vitest";
import { availabilitySchema } from "@cpsdesk/contracts";
import { apply, confirm, prepare, type Send } from "../../support/mcp/changes";
import { discoveredTools } from "../../support/mcp/discovery";
import { pageToolsFixture } from "../../support/mcp/fixture";
import { STALE, allow, read, refused } from "../../support/mcp/page-tools";
import { staffConnection } from "../../support/mcp/staff-reads";
import { caller, signInAs } from "../../support/people";
import { signIn } from "../../support/test-app";

const fixture = pageToolsFixture();
let director: Send;
let theirs: string;

const hours = async (send: Send) =>
  availabilitySchema.parse(await read(send, "get_my_availability"));

beforeAll(async () => {
  theirs = await signIn(fixture().portal.app, "beta");
  director = await staffConnection(fixture, ["meetings:read", "availability:write"]);
});

it("reads the hours the page shows, and needs its own approval to change them", async () => {
  const older = await staffConnection(fixture, ["meetings:read", "meetings:write"]);
  const names = (await discoveredTools(older)).map((tool) => tool.name);
  expect(names).toContain("get_my_availability");
  expect(names).not.toContain("set_my_availability");
  const page = await caller(fixture().portal.app, "demo")(
    fixture().cookie,
    "GET",
    "/api/meetings/availability",
  );
  expect(await hours(older)).toEqual(page.json());
});

it("changes only what was given, for this person and agency only", async () => {
  const beta = caller(fixture().portal.app, "beta");
  const untouched = (await beta(theirs, "GET", "/api/meetings/availability")).json();
  const before = await hours(director);
  const stale = await prepare(director, "set_my_availability", { horizonDays: 14 });
  const timeOff = [{ dateFrom: "2027-01-01", dateTo: "2027-01-03", label: "Holiday" }];
  await apply(director, "set_my_availability", { noticeHours: 48, timeOff });
  expect(await hours(director)).toEqual({ ...before, saved: true, noticeHours: 48, timeOff });
  expect(await confirm(director, stale)).toMatchObject({ result: { content: [{ text: STALE }] } });
  expect((await beta(theirs, "GET", "/api/meetings/availability")).json()).toEqual(untouched);
});

it("refuses an empty change and hours that end before they start", async () => {
  await refused(director, "set_my_availability", {});
  const { weekly } = await hours(director);
  const wrong = { ...weekly, mon: [["17:00", "09:00"]] };
  await refused(director, "set_my_availability", { weekly: wrong });
});

it("closes with the Calendar page", async () => {
  const { app } = fixture().portal;
  const cookie = await signInAs(app, "super_admin", "demo");
  const { id } = (await caller(app, "demo")(cookie, "GET", "/api/auth/me")).json();
  await allow(fixture, id, "calendar.use", true);
  const send = await staffConnection(fixture, ["meetings:read", "availability:write"], cookie);
  const pending = await prepare(send, "set_my_availability", { bufferMinutes: 15 });
  await allow(fixture, id, "calendar.use", false);
  expect(await confirm(send, pending)).not.toHaveProperty("result.structuredContent.id");
  const names = (await discoveredTools(send)).map((tool) => tool.name);
  expect(names).not.toContain("get_my_availability");
  expect(names).not.toContain("set_my_availability");
});
