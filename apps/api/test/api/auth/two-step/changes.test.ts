import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { demoEmail } from "@cpsdesk/db";
import { startTestApp, type TestApp } from "../../support/test-app";
import { appCode, browserOn, setUpApp, type TestBrowser } from "../../support/two-step";

let testApp: TestApp;
let director: TestBrowser;

beforeAll(async () => {
  testApp = await startTestApp({ twoStep: true });
  director = browserOn(testApp);
  await setUpApp(director, "director");
}, 120_000);

afterAll(async () => {
  await testApp?.close();
});

const idOf = async (browser: TestBrowser) => (await browser.get("/api/auth/me")).json().id;
/** What the staff list offers; false too for whoever may not open it. */
async function mayReset(browser: TestBrowser, id: string) {
  const { items = [] } = (await browser.get("/api/settings/staff")).json();
  return items.find((person: { id: string }) => person.id === id)?.can.resetTwoStep ?? false;
}
const reset = (by: TestBrowser, id: string) => by.post(`/api/people/${id}/two-step/reset`);

describe("changing your own two-step sign-in", () => {
  it("new recovery codes need a code, and end the old ones", async () => {
    const browser = browserOn(testApp);
    const { key, recoveryCodes } = await setUpApp(browser, "admin");
    const wrong = await browser.post("/api/me/two-step/recovery-codes", { code: "000000" });
    expect(wrong.statusCode).toBe(400);
    const renewed = await browser.post("/api/me/two-step/recovery-codes", { code: appCode(key) });
    expect(renewed.statusCode, renewed.body).toBe(200);
    expect(renewed.json().recoveryCodes).toHaveLength(10);

    const next = browserOn(testApp);
    await next.signIn("admin");
    const old = { code: recoveryCodes[0], trustDevice: false };
    expect((await next.post("/api/auth/two-step/verify", old)).statusCode).toBe(400);
  });

  it("a new phone replaces the old one only once its first code is right", async () => {
    const browser = browserOn(testApp);
    const { key, recoveryCodes } = await setUpApp(browser, "super_admin");
    expect((await browser.post("/api/me/two-step/replace", { code: "000000" })).statusCode).toBe(
      400,
    );
    const allowed = await browser.post("/api/me/two-step/replace", { code: recoveryCodes[0] });
    expect(allowed.statusCode, allowed.body).toBe(204);
    expect((await browser.get("/api/auth/two-step")).json().step).toBe("setup");

    const other = browserOn(testApp);
    await other.signIn("super_admin");
    const oldPhone = { code: appCode(key), trustDevice: false };
    expect((await other.post("/api/auth/two-step/verify", oldPhone)).statusCode).toBe(200);

    const { key: newKey } = (await browser.post("/api/auth/two-step/app")).json();
    expect(newKey).not.toBe(key);
    const session = browser.jar.get("cps_session");
    const done = await browser.post("/api/auth/two-step/setup", {
      method: "app",
      code: appCode(newKey, -1),
      trustDevice: false,
    });
    expect(done.statusCode, done.body).toBe(200);
    expect(browser.jar.get("cps_session")).toBe(session);

    const later = browserOn(testApp);
    await later.signIn("super_admin");
    const stale = { code: appCode(key, 1), trustDevice: false };
    expect((await later.post("/api/auth/two-step/verify", stale)).statusCode).toBe(400);
    const current = { code: appCode(newKey), trustDevice: false };
    expect((await later.post("/api/auth/two-step/verify", current)).statusCode).toBe(200);
  });
});

describe("the Director's reset", () => {
  it("signs the person out everywhere and has them set it up again", async () => {
    const browser = browserOn(testApp);
    await setUpApp(browser, "account_manager", true);
    const id = await idOf(browser);
    expect(await mayReset(director, id)).toBe(true);
    expect(await mayReset(browser, id)).toBe(false);
    expect((await reset(director, id)).statusCode).toBe(204);
    expect(await mayReset(director, id)).toBe(false);
    expect(await browser.isSignedIn()).toBe(false);
    await browser.signIn("account_manager");
    expect((await browser.get("/api/auth/two-step")).json().step).toBe("setup");
    await testApp.mailSettled();
    const mail = testApp.mail.lastTo(demoEmail("account_manager", "acme"))!;
    expect(mail.subject).toBe("Two-step sign-in was reset");
    expect(mail.text).not.toContain("Browser:");
    expect((await reset(director, id)).statusCode).toBe(404);
  });

  it("cancels a sign-in that still waits for its code", async () => {
    const person = browserOn(testApp);
    await setUpApp(person, "account_manager");
    const waiting = browserOn(testApp);
    await waiting.signIn("account_manager");
    expect((await waiting.get("/api/auth/two-step")).json().step).toBe("verify");
    expect((await reset(director, await idOf(person))).statusCode).toBe(204);
    expect((await waiting.get("/api/auth/two-step")).statusCode).toBe(410);
    expect((await waiting.post("/api/auth/two-step/app")).statusCode).toBe(410);
  });

  it("is the Director's alone, and never for themself", async () => {
    const client = browserOn(testApp);
    await client.signIn("client");
    const { key } = (await client.post("/api/auth/two-step/app")).json();
    const setup = { method: "app", code: appCode(key), trustDevice: false };
    await client.post("/api/auth/two-step/setup", setup);
    const directorId = await idOf(director);
    expect((await reset(client, directorId)).statusCode).toBe(403);
    expect((await reset(director, directorId)).statusCode).toBe(404);
    expect((await reset(director, "not-an-id")).statusCode).toBe(404);
    expect((await reset(director, await idOf(client))).statusCode).toBe(204);
  });
});

describe("where two-step sign-in is off", () => {
  it("nobody is asked, and its pages aren't there", async () => {
    const demo = await startTestApp({ twoStep: true, demo: true });
    try {
      const browser = browserOn(demo);
      expect((await browser.signIn("admin")).json()).toHaveProperty("email");
      expect((await browser.get("/api/me/two-step")).statusCode).toBe(404);
    } finally {
      await demo.close();
    }
  }, 120_000);
});
