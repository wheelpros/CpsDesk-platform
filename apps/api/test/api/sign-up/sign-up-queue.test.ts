import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  auditEvents,
  createDb,
  DEMO_PASSWORD,
  demoEmail,
  eq,
  signUpRequests,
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
let acmeId: string;
let director: string;

beforeAll(async () => {
  testApp = await startTestApp();
  owner = createDb(testApp.database.ownerUrl, 1);
  acmeId = (
    await testApp.app.inject({ url: "/api/agency", headers: { host: hostOf("acme") } })
  ).json().id;
  director = await signIn(testApp.app, "acme");
}, 120_000);

afterAll(async () => {
  await owner?.pool.end();
  await testApp?.close();
});

function call(cookie: string, method: "GET" | "POST", url: string) {
  return testApp.app.inject({
    method,
    url,
    headers: { host: hostOf("acme"), origin: originOf("acme"), cookie },
  });
}

/** A waiting request, written straight to the database. */
async function waitingRequest(overrides: Partial<typeof signUpRequests.$inferInsert> = {}) {
  const [row] = await withTenant(owner.db, acmeId, (tx) =>
    tx
      .insert(signUpRequests)
      .values({
        agencyId: acmeId,
        name: "Khalid Mansour",
        email: `khalid-${crypto.randomUUID()}@nakheel.test`,
        companyName: "Nakheel Dental",
        locale: "en",
        ...overrides,
      })
      .returning(),
  );
  return row!;
}

describe("the sign-up queue", () => {
  it("shows the Director what is waiting, oldest first, and searches it", async () => {
    const request = await waitingRequest({ companyName: "Searchable Ltd" });
    const all = (await call(director, "GET", "/api/clients/sign-ups")).json();
    expect(all).toMatchObject({ page: 1, pageSize: 10 });
    expect(all.items.map((r: { email: string }) => r.email)).toContain("grace@brightpath.test");
    const found = (await call(director, "GET", "/api/clients/sign-ups?search=searchable")).json();
    expect(found.items.map((r: { id: string }) => r.id)).toEqual([request.id]);
    expect(found.total).toBe(1);
  });

  it("treats % and _ in a search as plain characters", async () => {
    const res = await call(director, "GET", "/api/clients/sign-ups?search=%25");
    expect(res.json().items).toEqual([]);
  });

  it("is closed to staff who neither decide nor see every client", async () => {
    const manager = await signIn(
      testApp.app,
      "acme",
      DEMO_PASSWORD,
      demoEmail("account_manager", "acme"),
    );
    expect((await call(manager, "GET", "/api/clients/sign-ups")).statusCode).toBe(403);
  });

  it("warns when an approved client already has the company name", async () => {
    const duplicate = await waitingRequest({ companyName: "  northwind trading " });
    const fresh = await waitingRequest({ companyName: "Brand New Co" });
    const dup = (await call(director, "GET", `/api/clients/sign-ups/${duplicate.id}`)).json();
    const ok = (await call(director, "GET", `/api/clients/sign-ups/${fresh.id}`)).json();
    expect(dup.companyTaken).toBe(true);
    expect(ok).toMatchObject({ company: "Brand New Co", companyTaken: false });
  });
});

describe("approving a sign-up", () => {
  it("makes a client account whose owner sets a password from the emailed link", async () => {
    const request = await waitingRequest();
    const res = await call(director, "POST", `/api/clients/sign-ups/${request.id}/approve`);
    expect(res.statusCode).toBe(200);
    const { clientId } = res.json();

    await testApp.mailSettled();
    const token = /#token=([\w-]{43})/.exec(testApp.mail.lastTo(request.email)!.text)![1]!;
    const accepted = await testApp.app.inject({
      method: "POST",
      url: "/api/invitations/accept",
      headers: { host: hostOf("acme"), origin: originOf("acme") },
      payload: { token, name: request.name, password: "khalid-passphrase-1" },
      remoteAddress: freshAddress(),
    });
    expect(accepted.statusCode).toBe(200);
    await signIn(testApp.app, "acme", "khalid-passphrase-1", request.email);
    const [decided] = await withTenant(owner.db, acmeId, (tx) =>
      tx.select().from(signUpRequests).where(eq(signUpRequests.id, request.id)),
    );
    expect(decided).toMatchObject({ status: "approved", decidedBy: expect.any(String) });
    const audit = await withTenant(owner.db, acmeId, (tx) =>
      tx.select().from(auditEvents).where(eq(auditEvents.targetId, clientId)),
    );
    expect(audit.map((a) => a.action)).toContain("client.sign_up_approved");
  });

  it("writes to the owner in the language they registered in", async () => {
    const request = await waitingRequest({ locale: "ar" });
    await call(director, "POST", `/api/clients/sign-ups/${request.id}/approve`);
    await testApp.mailSettled();
    expect(testApp.mail.lastTo(request.email)!.html).toContain('dir="rtl"');
  });

  it("happens once", async () => {
    const request = await waitingRequest();
    await call(director, "POST", `/api/clients/sign-ups/${request.id}/approve`);
    const again = await call(director, "POST", `/api/clients/sign-ups/${request.id}/approve`);
    expect(again.statusCode).toBe(404);
  });

  it("refuses when the email got an account in the meantime", async () => {
    const request = await waitingRequest({ email: "Director@acme.test" });
    const res = await call(director, "POST", `/api/clients/sign-ups/${request.id}/approve`);
    expect(res.statusCode).toBe(409);
  });

  it("is only for people who hold clients.approve", async () => {
    const request = await waitingRequest();
    const admin = await signIn(
      testApp.app,
      "acme",
      DEMO_PASSWORD,
      demoEmail("super_admin", "acme"),
    );
    const res = await call(admin, "POST", `/api/clients/sign-ups/${request.id}/approve`);
    expect(res.statusCode).toBe(403);
  });
});

describe("rejecting a sign-up", () => {
  it("declines the request, which then can't sign in or be decided again", async () => {
    const request = await waitingRequest();
    expect(
      (await call(director, "POST", `/api/clients/sign-ups/${request.id}/reject`)).statusCode,
    ).toBe(204);
    expect((await call(director, "GET", `/api/clients/sign-ups/${request.id}`)).statusCode).toBe(
      404,
    );
    const signInAttempt = await testApp.app.inject({
      method: "POST",
      url: "/api/auth/sign-in",
      headers: { host: hostOf("acme"), origin: originOf("acme") },
      payload: { email: request.email, password: "khalid-passphrase-1" },
      remoteAddress: freshAddress(),
    });
    expect(signInAttempt.statusCode).toBe(401);
    expect(
      (await call(director, "POST", `/api/clients/sign-ups/${request.id}/approve`)).statusCode,
    ).toBe(404);
  });

  it("answers a malformed id with the same 404", async () => {
    for (const url of ["/api/clients/sign-ups/x", "/api/clients/sign-ups/x/reject"]) {
      const res = await call(director, url.endsWith("reject") ? "POST" : "GET", url);
      expect(res.statusCode).toBe(404);
    }
  });
});
