import { agencyBySubdomain, createDb, demoEmail, sql, withTenant } from "@cpsdesk/db";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { newToken } from "../../../src/core/auth/tokens";
import { startTestApp, type TestApp } from "../support/test-app";
import { browserOn, emailedCode, setUpEmail } from "../support/two-step";
import { DESK } from "./support/sales-desk";

const EMAIL = demoEmail("director", DESK);
let testApp: TestApp;

beforeAll(async () => {
  testApp = await startTestApp({
    twoStep: true,
    salesDesk: { DEMO_SITE_URL: "https://demo.cpsdesk.test", DEMO_SITE_KEY: newToken() },
  });
}, 120_000);

afterAll(async () => {
  await testApp?.close();
});

async function onDesk(statement: ReturnType<typeof sql>) {
  const { db, pool } = createDb(testApp.database.ownerUrl, 1);
  const { id } = (await agencyBySubdomain(db, DESK))!;
  await withTenant(db, id, (tx) => tx.execute(statement));
  await pool.end();
}

describe("signing in to the sales desk", () => {
  it("offers the Director emailed codes, and never the app", async () => {
    const browser = browserOn(testApp);
    await browser.signIn("director");
    const state = (await browser.get("/api/auth/two-step")).json();
    expect(state).toMatchObject({ step: "setup", choices: ["email"] });
    const app = { method: "app", code: "123456", trustDevice: false };
    expect((await browser.post("/api/auth/two-step/setup", app)).statusCode).toBe(409);
    expect(await browser.isSignedIn()).toBe(false);
  });

  it("needs the emailed code after the password", async () => {
    await setUpEmail(testApp, browserOn(testApp), "director");
    await onDesk(sql`delete from email_codes`);

    const browser = browserOn(testApp);
    expect((await browser.signIn("director")).json()).toEqual({ twoStep: true });
    expect(await browser.isSignedIn()).toBe(false);
    const code = await emailedCode(testApp, EMAIL);
    const verify = { code, trustDevice: false };
    expect((await browser.post("/api/auth/two-step/verify", verify)).statusCode).toBe(200);
    expect(await browser.isSignedIn()).toBe(true);
  });

  it("moves someone who had the app over to emailed codes", async () => {
    await onDesk(sql`update two_step_settings set method = 'app', sealed_secret = 'unused'`);
    await onDesk(sql`delete from email_codes`);
    const browser = browserOn(testApp);
    await setUpEmail(testApp, browser, "director");
    expect((await browser.get("/api/me/two-step")).json().method).toBe("email");
  });
});
