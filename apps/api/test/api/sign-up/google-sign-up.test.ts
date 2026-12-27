import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  createDb,
  demoEmail,
  eq,
  oauthLogins,
  signUpRequests,
  withTenant,
  type Db,
} from "@cpsdesk/db";
import { fakeGoogle } from "../support/fake-google";
import { browserAt } from "../support/google-trip";
import { hostOf, startTestApp, type TestApp } from "../support/test-app";

let testApp: TestApp;
let owner: { db: Db; pool: { end: () => Promise<void> } };

beforeAll(async () => {
  testApp = await startTestApp({ google: fakeGoogle });
  owner = createDb(testApp.database.ownerUrl, 1);
}, 120_000);

afterAll(async () => {
  await owner?.pool.end();
  await testApp?.close();
});

const PAGE = "/sign-up/google";
const API = "/api/sign-up/google";
const REQUEST = { name: "Huda Ali", company: "Desert Rose", locale: "en" };

async function agencyId(subdomain: string): Promise<string> {
  const res = await testApp.app.inject({
    url: "/api/agency",
    headers: { host: hostOf(subdomain) },
  });
  return res.json().id;
}

const requestsFrom = async (subdomain: string, email: string) =>
  withTenant(owner.db, await agencyId(subdomain), (tx) =>
    tx.select().from(signUpRequests).where(eq(signUpRequests.email, email)),
  );

async function newcomer(email: string) {
  const browser = browserAt(testApp, "acme");
  expect(await browser.continueWithGoogle({ email, name: "Huda" })).toBe(PAGE);
  return browser;
}

describe("asking for an account with Google", () => {
  it("fills in what Google knows, and stores nothing for the team yet", async () => {
    const browser = await newcomer("fills-in@gmail.com");
    expect((await browser.open(API)).json()).toEqual({
      email: "fills-in@gmail.com",
      name: "Huda",
      isWaiting: false,
    });
    expect(browser.cookies.has("cps_session")).toBe(false);
    expect(await requestsFrom("acme", "fills-in@gmail.com")).toHaveLength(0);
  });

  it("sends the finished request to the team, once", async () => {
    const browser = await newcomer("finishes@gmail.com");
    expect((await browser.open(API, REQUEST)).statusCode).toBe(202);
    expect(await requestsFrom("acme", "finishes@gmail.com")).toMatchObject([
      { name: "Huda Ali", companyName: "Desert Rose", status: "pending" },
    ]);
    expect(browser.cookies.has("cps_google_newcomer")).toBe(false);
  });

  it("keeps the email Google confirmed, whatever the form says", async () => {
    const browser = await newcomer("really-me@gmail.com");
    await browser.open(API, { ...REQUEST, email: "someone-else@gmail.com" });
    expect(await requestsFrom("acme", "someone-else@gmail.com")).toHaveLength(0);
    expect(await requestsFrom("acme", "really-me@gmail.com")).toHaveLength(1);
  });

  it("needs a company", async () => {
    const browser = await newcomer("no-company@gmail.com");
    expect((await browser.open(API, { ...REQUEST, company: " " })).statusCode).toBe(400);
  });

  it("says when an earlier request still waits", async () => {
    await (await newcomer("asks-twice@gmail.com")).open(API, REQUEST);
    const again = await newcomer("asks-twice@gmail.com");
    expect((await again.open(API)).json().isWaiting).toBe(true);
    await again.open(API, REQUEST);
    expect(await requestsFrom("acme", "asks-twice@gmail.com")).toHaveLength(1);
  });

  it("treats another agency's person as a newcomer", async () => {
    await newcomer(demoEmail("director", "beta"));
  });

  it("signs in someone who has an account, from the same button", async () => {
    const browser = browserAt(testApp, "acme");
    await browser.continueWithGoogle({ email: demoEmail("admin", "acme") });
    expect((await browser.open("/api/auth/me")).json().email).toBe(demoEmail("admin", "acme"));
  });

  it("opens nothing without the browser's own secret, or after it expires", async () => {
    expect((await browserAt(testApp, "acme").open(API)).statusCode).toBe(410);
    const forged = browserAt(testApp, "acme");
    forged.cookies.set("cps_google_newcomer", "A".repeat(43));
    expect((await forged.open(API, REQUEST)).statusCode).toBe(410);

    const late = await newcomer("late@gmail.com");
    await withTenant(owner.db, await agencyId("acme"), (tx) =>
      tx
        .update(oauthLogins)
        .set({ expiresAt: new Date(0) })
        .where(eq(oauthLogins.newcomerEmail, "late@gmail.com")),
    );
    expect((await late.open(API, REQUEST)).statusCode).toBe(410);
  });

  it("doesn't accept the secret from before the trip to Google finished", async () => {
    const browser = browserAt(testApp, "acme");
    const start = await browser.open("/api/auth/google/start");
    const early = browser.cookies.get("cps_google")!;
    await browser.returnFrom(start.headers.location as string, { email: "early@gmail.com" });
    browser.cookies.set("cps_google_newcomer", early);
    expect((await browser.open(API)).statusCode).toBe(410);
  });
});
