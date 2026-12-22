import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  createDb,
  DEMO_PASSWORD,
  demoEmail,
  sql,
  withTenant,
  type Db,
  type SQL,
} from "@cpsdesk/db";
import { startTestApp, type TestApp } from "../../support/test-app";
import { appCode, browserOn, emailedCode, setUpApp } from "../../support/two-step";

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

/** Runs as one agency: row level security hides the rows from the owner too. */
async function inAgency<T extends Record<string, unknown>>(subdomain: string, query: SQL) {
  const found = await owner.db.execute<{ id: string }>(
    sql`select id from agencies where subdomain = ${subdomain}`,
  );
  return withTenant(owner.db, found.rows[0]!.id, (tx) => tx.execute<T>(query));
}

const verify = (code: string, trustDevice = false) => ({ code, trustDevice });

describe("signing in with two steps, as staff", () => {
  it("the right password alone opens nothing", async () => {
    const browser = browserOn(testApp);
    const res = await browser.signIn("admin");
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ twoStep: true });
    expect(browser.jar.has("cps_session")).toBe(false);
    expect(await browser.isSignedIn()).toBe(false);
    expect((await browser.get("/api/me/two-step")).statusCode).toBe(401);
    expect((await browser.get("/api/auth/two-step")).json()).toEqual({
      step: "setup",
      method: null,
      choices: ["app"],
      email: demoEmail("admin", "acme"),
    });
  });

  it("sets up an app once, then asks for its code on every new browser", async () => {
    const { key, recoveryCodes } = await setUpApp(browserOn(testApp), "admin");
    expect(new Set(recoveryCodes).size).toBe(10);

    const browser = browserOn(testApp);
    await browser.signIn("admin");
    expect((await browser.get("/api/auth/two-step")).json()).toMatchObject({
      step: "verify",
      method: "app",
    });
    // Someone who only has the password can't put their own phone in place of the real one.
    expect((await browser.post("/api/auth/two-step/app")).statusCode).toBe(409);
    const own = { method: "app", code: "000000", trustDevice: false };
    expect((await browser.post("/api/auth/two-step/setup", own)).statusCode).toBe(409);
    expect((await browser.post("/api/auth/two-step/email")).statusCode).toBe(409);

    const right = await browser.post("/api/auth/two-step/verify", verify(appCode(key)));
    expect(right.statusCode, right.body).toBe(200);
    expect(right.json().email).toBe(demoEmail("admin", "acme"));
    expect(browser.jar.has("cps_pending")).toBe(false);
    expect(await browser.isSignedIn()).toBe(true);

    const replayed = browserOn(testApp);
    await replayed.signIn("admin");
    const again = await replayed.post("/api/auth/two-step/verify", verify(appCode(key)));
    expect(again.statusCode).toBe(400);
    expect(again.json().error.code).toBe("wrong_code");
    expect(await replayed.isSignedIn()).toBe(false);
  });

  it("emails the person when it is set up", async () => {
    await testApp.mailSettled();
    const mail = testApp.mail.sent.filter((m) => m.to === demoEmail("admin", "acme"));
    expect(mail.map((m) => m.subject)).toContain("Two-step sign-in was set up");
  });

  it("staff can't choose email", async () => {
    const browser = browserOn(testApp);
    await browser.signIn("super_admin");
    expect((await browser.post("/api/auth/two-step/email")).statusCode).toBe(409);
    const byEmail = { method: "email", code: "123456", trustDevice: false };
    expect((await browser.post("/api/auth/two-step/setup", byEmail)).statusCode).toBe(409);
  });

  it("a recovery code works once, however it is typed", async () => {
    const { recoveryCodes } = await setUpApp(browserOn(testApp), "account_manager");
    const typed = recoveryCodes[0]!.toLowerCase().replace("-", " ");
    const browser = browserOn(testApp);
    await browser.signIn("account_manager");
    expect((await browser.post("/api/auth/two-step/verify", verify(typed))).statusCode).toBe(200);
    const second = browserOn(testApp);
    await second.signIn("account_manager");
    expect((await second.post("/api/auth/two-step/verify", verify(typed))).statusCode).toBe(400);
    expect((await browser.get("/api/me/two-step")).json().recoveryCodesLeft).toBe(9);
  });

  it("nothing readable is stored", async () => {
    const { key, recoveryCodes } = await setUpApp(browserOn(testApp, "beta"), "admin", false);
    const { rows } = await inAgency<{ all: string }>(
      "beta",
      sql`
      select concat(
        (select json_agg(s) from two_step_settings s),
        (select json_agg(r) from recovery_codes r)) as all`,
    );
    expect(rows[0]!.all).toContain("sealed_secret");
    expect(rows[0]!.all).toContain("code_hash");
    expect(rows[0]!.all).not.toContain(key);
    for (const code of recoveryCodes) {
      expect(rows[0]!.all).not.toContain(code);
      expect(rows[0]!.all).not.toContain(code.replace("-", ""));
    }
  });

  it("the waiting sign-in runs out", async () => {
    const browser = browserOn(testApp);
    await browser.signIn("admin");
    await inAgency("acme", sql`update pending_sign_ins set expires_at = now()`);
    const late = await browser.get("/api/auth/two-step");
    expect(late.statusCode).toBe(410);
    expect(late.json().error.code).toBe("sign_in_again");
  });

  it("refuses codes for an account after too many wrong ones, wherever they come from", async () => {
    await setUpApp(browserOn(testApp, "beta"), "super_admin");
    for (let i = 0; i < 10; i++) {
      const guesser = browserOn(testApp, "beta");
      expect((await guesser.signIn("super_admin")).statusCode).toBe(200);
      const guess = await guesser.post("/api/auth/two-step/verify", verify("000000"));
      expect(guess.statusCode).toBe(400);
    }
    const guesser = browserOn(testApp, "beta");
    await guesser.signIn("super_admin");
    const blocked = await guesser.post("/api/auth/two-step/verify", verify("000000"));
    expect(blocked.statusCode).toBe(429);
  });
});

describe("trusting a device", () => {
  it("skips the code there for 30 days, and nowhere else", async () => {
    const browser = browserOn(testApp, "beta");
    await setUpApp(browser, "director", true);
    await browser.post("/api/auth/sign-out");
    expect((await browser.signIn("director")).json()).toHaveProperty("email");
    expect((await browserOn(testApp, "beta").signIn("director")).json()).toEqual({ twoStep: true });

    await browser.post("/api/auth/sign-out");
    await inAgency("beta", sql`update known_devices set trusted_until = now()`);
    expect((await browser.signIn("director")).json()).toEqual({ twoStep: true });
  });

  it("ends when the password changes, also on the browser that changed it", async () => {
    const browser = browserOn(testApp, "beta");
    await setUpApp(browser, "account_manager", true);
    const waiting = browserOn(testApp, "beta");
    await waiting.signIn("account_manager");
    const changed = await browser.post("/api/auth/password", {
      currentPassword: DEMO_PASSWORD,
      newPassword: "a-brand-new-passphrase",
    });
    expect(changed.statusCode).toBe(204);
    expect((await waiting.get("/api/auth/two-step")).statusCode).toBe(410);
    await browser.post("/api/auth/sign-out");
    const res = await browser.signIn("account_manager", "a-brand-new-passphrase");
    expect(res.json()).toEqual({ twoStep: true });
  });
});

describe("signing in with two steps, as a client", () => {
  const email = demoEmail("client", "acme");

  it("may use emailed codes, each once", async () => {
    const browser = browserOn(testApp);
    await browser.signIn("client");
    expect((await browser.get("/api/auth/two-step")).json().choices).toEqual(["app", "email"]);
    expect((await browser.post("/api/auth/two-step/email")).statusCode).toBe(202);
    const code = await emailedCode(testApp, email);
    const setup = { method: "email", code, trustDevice: false };
    expect((await browser.post("/api/auth/two-step/setup", setup)).statusCode).toBe(200);

    const next = browserOn(testApp);
    await next.signIn("client");
    expect((await next.post("/api/auth/two-step/verify", verify(code))).statusCode).toBe(400);
    await next.post("/api/auth/two-step/email");
    const fresh = await emailedCode(testApp, email);
    expect((await next.post("/api/auth/two-step/verify", verify(fresh))).statusCode).toBe(200);
  });

  it("gets one email a minute, and keeps the code out of the subject", async () => {
    const browser = browserOn(testApp);
    await browser.signIn("client");
    await browser.post("/api/auth/two-step/email");
    const code = await emailedCode(testApp, email);
    const sent = testApp.mail.sent.length;
    await browser.post("/api/auth/two-step/email");
    await testApp.mailSettled();
    expect(testApp.mail.sent).toHaveLength(sent);
    expect(testApp.mail.lastTo(email)!.subject).not.toContain(code);

    await inAgency("acme", sql`update email_codes set expires_at = now()`);
    const late = await browser.post("/api/auth/two-step/verify", verify(code));
    expect(late.statusCode).toBe(400);
  });
});
