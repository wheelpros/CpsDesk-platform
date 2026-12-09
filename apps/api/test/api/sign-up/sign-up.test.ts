import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { auditEvents, createDb, eq, signUpRequests, withTenant, type Db } from "@cpsdesk/db";
import { freshAddress, hostOf, originOf, startTestApp, type TestApp } from "../support/test-app";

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

const request = (subdomain: string, overrides: object = {}) =>
  testApp.app.inject({
    method: "POST",
    url: "/api/sign-up",
    headers: { host: hostOf(subdomain), origin: originOf(subdomain) },
    payload: {
      name: "Huda Ali",
      email: "huda@desert-rose.test",
      company: "Desert Rose",
      password: "a-long-enough-passphrase",
      locale: "en",
      ...overrides,
    },
    remoteAddress: freshAddress(),
  });

async function requestsOf(subdomain: string) {
  const res = await testApp.app.inject({
    method: "GET",
    url: "/api/agency",
    headers: { host: hostOf(subdomain) },
  });
  return withTenant(owner.db, res.json().id, (tx) => tx.select().from(signUpRequests));
}

describe("asking for a client account", () => {
  it("records a pending request with a hashed password, and audits it", async () => {
    expect((await request("acme")).statusCode).toBe(202);
    const saved = (await requestsOf("acme")).find((r) => r.email === "huda@desert-rose.test");
    expect(saved).toMatchObject({
      name: "Huda Ali",
      email: "huda@desert-rose.test",
      companyName: "Desert Rose",
      status: "pending",
    });
    expect(saved!.passwordHash).toMatch(/^\$argon2id\$/);
    const audit = await withTenant(owner.db, saved!.agencyId, (tx) =>
      tx.select().from(auditEvents).where(eq(auditEvents.action, "auth.sign_up_requested")),
    );
    expect(audit).toHaveLength(1);
  });

  it("answers the same for an address with an account or an open request, and stores nothing new", async () => {
    const before = (await requestsOf("acme")).length;
    const repeat = await request("acme");
    const existing = await request("acme", { email: "director@acme.test" });
    expect(repeat.statusCode).toBe(202);
    expect(existing.statusCode).toBe(202);
    expect(existing.body).toBe(repeat.body);
    expect(await requestsOf("acme")).toHaveLength(before);
  });

  it("keeps each agency's requests to itself", async () => {
    await request("beta", { email: "someone@beta-client.test", locale: "ar" });
    expect((await requestsOf("beta")).map((r) => r.email)).toContain("someone@beta-client.test");
    expect((await requestsOf("acme")).map((r) => r.email)).not.toContain(
      "someone@beta-client.test",
    );
  });

  it("can't create an account that signs in", async () => {
    const res = await testApp.app.inject({
      method: "POST",
      url: "/api/auth/sign-in",
      headers: { host: hostOf("acme"), origin: originOf("acme") },
      payload: { email: "huda@desert-rose.test", password: "a-long-enough-passphrase" },
      remoteAddress: freshAddress(),
    });
    expect(res.statusCode).toBe(401);
  });

  it.each(["fr", "de", "es", "it"])(
    "keeps a request made in %s in that language",
    async (locale) => {
      const email = `${locale}@desert-rose.test`;
      expect((await request("acme", { email, locale })).statusCode).toBe(202);
      const saved = (await requestsOf("acme")).find((r) => r.email === email);
      expect(saved?.locale).toBe(locale);
    },
  );

  it.each([
    ["no company", { company: "  " }],
    ["a short password", { password: "short" }],
    ["a bad email", { email: "huda" }],
    ["a language the portal does not offer", { email: "ja@desert-rose.test", locale: "ja" }],
  ])("refuses %s", async (_, overrides) => {
    expect((await request("acme", overrides)).statusCode).toBe(400);
  });
});
