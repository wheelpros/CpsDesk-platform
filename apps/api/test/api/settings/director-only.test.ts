import { STAFF_ROLES } from "@cpsdesk/permissions";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { caller, signInAs } from "../support/people";
import { signIn, startTestApp, type TestApp } from "../support/test-app";
import { DIRECTOR_KEYS, storeOldGrants } from "./director-grants";
import { demoStaffIds } from "./settings-calls";

let testApp: TestApp;
let call: ReturnType<typeof caller>;
let ids: Record<string, string>;

const SETTINGS_READS = [
  "/api/settings/company",
  "/api/settings/time-zone",
  "/api/settings/slides",
  "/api/settings/help-questions",
  "/api/settings/departments",
  "/api/settings/staff",
  "/api/settings/staff/options",
  "/api/settings/permissions/roles",
  "/api/settings/permissions/people",
];

beforeAll(async () => {
  testApp = await startTestApp();
  call = caller(testApp.app);
  ids = await demoStaffIds(call, await signIn(testApp.app, "acme"));
  for (const role of STAFF_ROLES) await storeOldGrants(testApp, "acme", ids[role]!);
}, 120_000);

afterAll(async () => {
  await testApp?.close();
});

describe("Settings belongs to the Director", () => {
  it.each(STAFF_ROLES)("refuses %s every section, old grants or not", async (role) => {
    const cookie = await signInAs(testApp.app, role);
    for (const url of SETTINGS_READS) {
      expect((await call(cookie, "GET", url)).statusCode, url).toBe(403);
    }
    const slide = await call(cookie, "PUT", `/api/settings/slides/${crypto.randomUUID()}`, {
      title: "Mine",
      subtitle: null,
      hidden: false,
    });
    expect(slide.statusCode).toBe(403);
    const color = await call(cookie, "PUT", "/api/settings/branding/color", { color: "#112233" });
    expect(color.statusCode).toBe(403);
    const me = (await call(cookie, "GET", "/api/auth/me")).json();
    for (const key of DIRECTOR_KEYS) expect(me.permissions).not.toContain(key);
  });

  it("opens every section to the Director", async () => {
    const cookie = await signIn(testApp.app, "acme");
    for (const url of SETTINGS_READS) {
      expect((await call(cookie, "GET", url)).statusCode, url).toBe(200);
    }
  });
});
