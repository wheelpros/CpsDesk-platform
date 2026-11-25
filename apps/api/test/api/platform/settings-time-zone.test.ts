import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { agencies, auditEvents, eq, withTenant } from "@cpsdesk/db";
import { signInAs } from "../support/people";
import { projectFixtures, type ProjectFixtures } from "../support/project-fixtures";
import { signIn, startTestApp, type TestApp } from "../support/test-app";

const URL = "/api/settings/time-zone";

let testApp: TestApp;
let f: ProjectFixtures;
let director: string;

beforeAll(async () => {
  testApp = await startTestApp();
  f = await projectFixtures(testApp);
  director = await signIn(testApp.app, "acme");
}, 120_000);

afterAll(async () => {
  await f?.close();
  await testApp?.close();
});

beforeEach(async () => {
  await f.owner.db
    .update(agencies)
    .set({ timeZone: "Europe/London", timeZoneSetAt: null })
    .where(eq(agencies.id, f.acmeId));
});

const detect = (timeZone: string) => f.call(director, "POST", `${URL}/detected`, { timeZone });
const choose = (timeZone: string, cookie = director) => f.call(cookie, "PUT", URL, { timeZone });
const current = async () => (await f.call(director, "GET", URL)).json();

describe("the agency's time zone", () => {
  it("starts as a guess the Director's browser settles once", async () => {
    expect(await current()).toEqual({ timeZone: "Europe/London", settled: false });
    expect((await detect("Africa/Cairo")).json()).toEqual({
      timeZone: "Africa/Cairo",
      settled: true,
    });
    expect((await detect("Asia/Dubai")).json().timeZone).toBe("Africa/Cairo");
  });

  it("keeps one answer when two browsers settle it at once", async () => {
    const answers = await Promise.all([detect("Africa/Cairo"), detect("Asia/Dubai")]);
    const zones = answers.map((res) => res.json().timeZone);
    expect(new Set(zones)).toEqual(new Set([(await current()).timeZone]));
  });

  it("is the Director's to change, and the change is recorded and takes effect", async () => {
    await detect("Africa/Cairo");
    expect((await choose("Asia/Dubai")).json()).toEqual({ timeZone: "Asia/Dubai", settled: true });
    expect((await f.call(director, "GET", "/api/agency")).json().timeZone).toBe("Asia/Dubai");
    const events = await withTenant(f.owner.db, f.acmeId, (tx) =>
      tx.select().from(auditEvents).where(eq(auditEvents.action, "agency.time_zone_changed")),
    );
    expect(events.at(-1)).toMatchObject({
      before: { timeZone: "Africa/Cairo" },
      after: { timeZone: "Asia/Dubai" },
    });
  });

  it("refuses zones that don't exist", async () => {
    for (const zone of ["Mars/Olympus", "", "x".repeat(65)]) {
      expect((await choose(zone)).statusCode).toBe(400);
      expect((await detect(zone)).statusCode).toBe(400);
    }
    expect(await current()).toEqual({ timeZone: "Europe/London", settled: false });
  });

  it("is closed to every other role and to clients", async () => {
    const others = [
      await signInAs(testApp.app, "account_manager"),
      await signInAs(testApp.app, "super_admin"),
      await signInAs(testApp.app, "admin"),
      await signIn(testApp.app, "acme", undefined, "client@acme.test"),
    ];
    for (const cookie of others) {
      expect((await f.call(cookie, "GET", URL)).statusCode).toBe(403);
      expect((await choose("Asia/Dubai", cookie)).statusCode).toBe(403);
      const detected = await f.call(cookie, "POST", `${URL}/detected`, { timeZone: "Asia/Dubai" });
      expect(detected.statusCode).toBe(403);
    }
    expect((await current()).timeZone).toBe("Europe/London");
  });
});
