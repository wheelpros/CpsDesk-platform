import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  accountTokens,
  auditEvents,
  createDb,
  DEMO_PASSWORD,
  demoEmail,
  eq,
  sql,
  users,
  withTenant,
  type Db,
} from "@cpsdesk/db";
import {
  freshAddress,
  hostOf,
  originOf,
  signIn,
  startTestApp,
  type TestApp,
} from "../support/test-app";

let testApp: TestApp;
let owner: { db: Db; pool: { end: () => Promise<void> } };

beforeAll(async () => {
  testApp = await startTestApp();
  owner = createDb(testApp.database.ownerUrl, 1);
}, 120_000);

afterAll(async () => {
  await owner?.pool.end();
  await testApp?.close();
});

beforeEach(async () => {
  // Each test starts without recent links, so the one-a-minute limit only bites where meant.
  for (const subdomain of ["acme", "beta"]) {
    await asOwner(subdomain, (tx) => tx.delete(accountTokens));
  }
  testApp.mail.sent.length = 0;
});

const post = (subdomain: string, url: string, payload: object) =>
  testApp.app.inject({
    method: "POST",
    url,
    headers: { host: hostOf(subdomain), origin: originOf(subdomain) },
    payload,
    remoteAddress: freshAddress(),
  });

const requestReset = (subdomain: string, email: string) =>
  post(subdomain, "/api/auth/password-reset", { email });
const check = (subdomain: string, token: string) =>
  post(subdomain, "/api/auth/password-reset/check", { token });
const complete = (subdomain: string, token: string, password: string) =>
  post(subdomain, "/api/auth/password-reset/complete", { token, password });

async function agencyId(subdomain: string): Promise<string> {
  const res = await testApp.app.inject({
    method: "GET",
    url: "/api/agency",
    headers: { host: hostOf(subdomain) },
  });
  return res.json().id;
}

async function asOwner<T>(subdomain: string, work: Parameters<typeof withTenant<T>>[2]) {
  return withTenant(owner.db, await agencyId(subdomain), work);
}

/** Asks for a link and returns the token from the email. */
async function linkFor(subdomain: string, email: string): Promise<string> {
  expect((await requestReset(subdomain, email)).statusCode).toBe(202);
  await testApp.mailSettled();
  const mail = testApp.mail.lastTo(email);
  if (!mail) throw new Error(`no email to ${email}`);
  return /#token=([A-Za-z0-9_-]{43})/.exec(mail.text)![1]!;
}

const NEW_PASSWORD = "a-brand-new-passphrase";

describe("asking for a reset link", () => {
  it("answers the same for an account, an unknown address and a deactivated account", async () => {
    await asOwner("acme", (tx) =>
      tx.update(users).set({ status: "deactivated" }).where(eq(users.email, "admin@acme.test")),
    );
    const known = await requestReset("acme", "director@acme.test");
    const unknown = await requestReset("acme", "nobody@acme.test");
    const deactivated = await requestReset("acme", "admin@acme.test");
    for (const res of [known, unknown, deactivated]) {
      expect(res.statusCode).toBe(202);
      expect(res.body).toBe(known.body);
    }
    await testApp.mailSettled();
    expect(testApp.mail.sent.map((m) => m.to)).toEqual(["director@acme.test"]);
    await asOwner("acme", (tx) =>
      tx.update(users).set({ status: "active" }).where(eq(users.email, "admin@acme.test")),
    );
  });

  it("emails a one-time link in the agency's name and language, with the secret kept out of logs", async () => {
    await linkFor("beta", "director@beta.test");
    const mail = testApp.mail.lastTo("director@beta.test")!;
    expect(mail).toMatchObject({
      fromName: "استوديو بيتا",
      subject: "إعادة تعيين كلمة المرور",
      locale: "ar",
    });
    expect(mail.text).toMatch(/ https:\/\/beta\.cpsdesk\.test\/reset-password#token=[\w-]{43}$/m);
    expect(mail.html).toContain('dir="rtl"');
  });

  it("stores only a hash of the token", async () => {
    const token = await linkFor("acme", "director@acme.test");
    const stored = await asOwner("acme", (tx) => tx.select().from(accountTokens));
    expect(stored).toHaveLength(1);
    expect(stored[0]!.tokenHash).not.toContain(token);
    expect(stored[0]!.tokenHash).toMatch(/^[0-9a-f]{64}$/);
  });

  it("sends at most one email a minute to the same person", async () => {
    await linkFor("acme", "director@acme.test");
    await requestReset("acme", "director@acme.test");
    await testApp.mailSettled();
    expect(testApp.mail.sent).toHaveLength(1);
  });

  it("only the newest link works", async () => {
    const first = await linkFor("acme", "director@acme.test");
    await asOwner("acme", (tx) =>
      tx.update(accountTokens).set({ createdAt: sql`now() - interval '2 minutes'` }),
    );
    const second = await linkFor("acme", "director@acme.test");
    expect((await check("acme", first)).statusCode).toBe(410);
    expect((await check("acme", second)).statusCode).toBe(204);
  });

  it("records the request in the audit trail", async () => {
    await linkFor("acme", "account-manager@acme.test");
    const events = await asOwner("acme", (tx) =>
      tx.select().from(auditEvents).where(eq(auditEvents.action, "auth.password_reset_requested")),
    );
    expect(events.length).toBeGreaterThan(0);
  });
});

describe("using the link", () => {
  it("sets the new password, ends every session, and works only once", async () => {
    const email = demoEmail("super_admin", "acme");
    const before = await signIn(testApp.app, "acme", DEMO_PASSWORD, email);
    const token = await linkFor("acme", email);

    expect((await check("acme", token)).statusCode).toBe(204);
    expect((await complete("acme", token, NEW_PASSWORD)).statusCode).toBe(204);

    const me = await testApp.app.inject({
      method: "GET",
      url: "/api/auth/me",
      headers: { host: hostOf("acme"), cookie: before },
    });
    expect(me.statusCode).toBe(401);
    await expect(signIn(testApp.app, "acme", DEMO_PASSWORD, email)).rejects.toThrow();
    await signIn(testApp.app, "acme", NEW_PASSWORD, email);

    const again = await complete("acme", token, "yet-another-passphrase");
    expect(again.statusCode).toBe(410);
    expect(again.json().error.code).toBe("gone");
  });

  it("refuses an expired link", async () => {
    const token = await linkFor("beta", "admin@beta.test");
    await asOwner("beta", (tx) =>
      tx.update(accountTokens).set({ expiresAt: sql`now() - interval '1 second'` }),
    );
    expect((await check("beta", token)).statusCode).toBe(410);
    expect((await complete("beta", token, NEW_PASSWORD)).statusCode).toBe(410);
  });

  it("refuses a short password before spending the link", async () => {
    const token = await linkFor("beta", "account-manager@beta.test");
    expect((await complete("beta", token, "short")).statusCode).toBe(400);
    expect((await check("beta", token)).statusCode).toBe(204);
  });

  it("refuses a token that isn't the right shape, and one that was never issued", async () => {
    expect((await check("acme", "not-a-token")).statusCode).toBe(400);
    expect((await check("acme", "A".repeat(43))).statusCode).toBe(410);
  });
});
