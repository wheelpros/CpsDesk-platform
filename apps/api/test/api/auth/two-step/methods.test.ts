import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createDb, demoEmail, sql, withTenant, type Db } from "@cpsdesk/db";
import { startTestApp, type TestApp } from "../../support/test-app";
import {
  appCode,
  browserOn,
  emailedCode,
  setUpApp,
  setUpEmail,
  type TestBrowser,
} from "../../support/two-step";

let testApp: TestApp;
let owner: { db: Db; pool: { end: () => Promise<void> } };

beforeAll(async () => {
  testApp = await startTestApp({ twoStep: true });
  owner = createDb(testApp.database.ownerUrl, 1);
}, 120_000);

afterAll(async () => {
  await owner?.pool.end();
  await testApp?.close();
});

const stateOf = async (browser: TestBrowser) => (await browser.get("/api/auth/two-step")).json();
const verify = (browser: TestBrowser, code: string) =>
  browser.post("/api/auth/two-step/verify", { code, trustDevice: false });
const byEmail = (code: string) => ({ method: "email", code, trustDevice: false });

describe("staff choosing where codes come from", () => {
  it.each(["admin", "super_admin", "account_manager"] as const)(
    "%s may set up email, and signs in with its codes",
    async (person) => {
      const browser = browserOn(testApp);
      await browser.signIn(person);
      expect((await stateOf(browser)).choices).toEqual(["app", "email"]);
      await setUpEmail(testApp, browser, person);
      expect((await browser.get("/api/me/two-step")).json().method).toBe("email");

      const next = browserOn(testApp);
      expect((await next.signIn(person)).json()).toEqual({ twoStep: true });
      const code = await emailedCode(testApp, demoEmail(person, "acme"));
      expect((await verify(next, code)).statusCode).toBe(200);
    },
  );

  it("may change from the app to email", async () => {
    const browser = browserOn(testApp, "beta");
    const { recoveryCodes } = await setUpApp(browser, "admin");
    await browser.post("/api/me/two-step/replace", { code: recoveryCodes[0] });
    expect(await stateOf(browser)).toMatchObject({ step: "setup", choices: ["app", "email"] });
    expect((await browser.post("/api/auth/two-step/email")).statusCode).toBe(202);
    const code = await emailedCode(testApp, demoEmail("admin", "beta"));
    expect((await browser.post("/api/auth/two-step/setup", byEmail(code))).statusCode).toBe(200);
    expect((await browser.get("/api/me/two-step")).json().method).toBe("email");
  });
});

describe("the Director", () => {
  it("can't set up email, nor change to it", async () => {
    const browser = browserOn(testApp);
    await browser.signIn("director");
    expect((await stateOf(browser)).choices).toEqual(["app"]);
    expect((await browser.post("/api/auth/two-step/email")).statusCode).toBe(409);
    const refused = await browser.post("/api/auth/two-step/setup", byEmail("123456"));
    expect(refused.statusCode).toBe(409);

    const { recoveryCodes } = await setUpApp(browser, "director");
    await browser.post("/api/me/two-step/replace", { code: recoveryCodes[0] });
    expect(await stateOf(browser)).toMatchObject({ step: "setup", choices: ["app"] });
    expect((await browser.post("/api/auth/two-step/email")).statusCode).toBe(409);
    const changed = await browser.post("/api/auth/two-step/setup", byEmail("123456"));
    expect(changed.statusCode).toBe(409);
    expect((await browser.get("/api/me/two-step")).json().method).toBe("app");
  });
});

describe("becoming the Director with codes by email", () => {
  /** Hands the role over in the database: nothing in the portal does it. */
  async function makeDirector(subdomain: string, email: string) {
    const { rows } = await owner.db.execute<{ id: string }>(
      sql`select id from agencies where subdomain = ${subdomain}`,
    );
    await withTenant(owner.db, rows[0]!.id, async (tx) => {
      await tx.execute(sql`update users set role = 'admin' where role = 'director'`);
      await tx.execute(sql`update users set role = 'director' where email = ${email}`);
    });
  }

  it("ends email codes everywhere, and asks for the app at the next sign-in", async () => {
    const person = "super_admin";
    const email = demoEmail(person, "beta");
    const open = browserOn(testApp, "beta");
    await setUpEmail(testApp, open, person, true);
    const { recoveryCodes } = (
      await open.post("/api/me/two-step/recovery-codes", {
        code: await freshCode(open, email),
      })
    ).json() as { recoveryCodes: string[] };

    const otherTrusted = browserOn(testApp, "beta");
    await otherTrusted.signIn(person);
    await otherTrusted.post("/api/auth/two-step/verify", {
      code: recoveryCodes[0],
      trustDevice: true,
    });
    await otherTrusted.post("/api/auth/sign-out");
    expect((await otherTrusted.signIn(person)).json()).toHaveProperty("email");
    await otherTrusted.post("/api/auth/sign-out");

    const waiting = browserOn(testApp, "beta");
    await waiting.signIn(person);
    const code = await freshCode(waiting, email, "/api/auth/two-step/email");

    await makeDirector("beta", email);

    // A sign-in that was waiting for its emailed code: neither that nor a recovery code skips the app.
    expect(await stateOf(waiting)).toMatchObject({ step: "setup", method: null, choices: ["app"] });
    expect((await verify(waiting, code)).statusCode).toBe(409);
    expect((await verify(waiting, recoveryCodes[1]!)).statusCode).toBe(409);
    expect((await waiting.post("/api/auth/two-step/setup", byEmail(code))).statusCode).toBe(409);

    // The open session goes on, but an emailed code changes nothing in it. A recovery code still does.
    expect((await open.get("/api/me/two-step")).json()).toMatchObject({ method: null });
    expect((await open.post("/api/me/two-step/email")).statusCode).toBe(409);
    expect((await open.post("/api/me/two-step/replace", { code })).statusCode).toBe(400);
    const recovered = await open.post("/api/me/two-step/replace", { code: recoveryCodes[1] });
    expect(recovered.statusCode).toBe(204);

    // A trusted browser has to set the app up too.
    await open.post("/api/auth/sign-out");
    expect((await open.signIn(person)).json()).toEqual({ twoStep: true });
    const { key } = await setUpApp(open, person);
    expect((await open.get("/api/me/two-step")).json().method).toBe("app");

    // The trust another browser got from an emailed code doesn't carry over to the app.
    expect((await otherTrusted.signIn(person)).json()).toEqual({ twoStep: true });
    expect(await stateOf(otherTrusted)).toMatchObject({ step: "verify", method: "app" });
    expect((await verify(otherTrusted, appCode(key))).statusCode).toBe(200);
  });

  it("changes nothing at another agency", async () => {
    const acme = browserOn(testApp);
    await acme.signIn("super_admin");
    expect(await stateOf(acme)).toMatchObject({ step: "verify", method: "email" });
  });

  /** Forgets the last code first, since only one goes out a minute. */
  async function freshCode(browser: TestBrowser, email: string, url = "/api/me/two-step/email") {
    const { rows } = await owner.db.execute<{ id: string }>(
      sql`select id from agencies where subdomain = 'beta'`,
    );
    await withTenant(owner.db, rows[0]!.id, (tx) => tx.execute(sql`delete from email_codes`));
    expect((await browser.post(url)).statusCode).toBe(202);
    return emailedCode(testApp, email);
  }
});
