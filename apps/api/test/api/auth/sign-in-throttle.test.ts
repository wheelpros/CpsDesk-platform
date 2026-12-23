import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  auditEvents,
  createDb,
  DEMO_PASSWORD,
  demoEmail,
  eq,
  knownDevices,
  withTenant,
  type Db,
} from "@cpsdesk/db";
import { agencyIdOf } from "../support/people";
import { freshAddress, hostOf, originOf, startTestApp, type TestApp } from "../support/test-app";

const TRIES = 10;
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

interface Try {
  email: string;
  password?: string;
  address?: string;
  cookie?: string;
  subdomain?: string;
}

const signIn = ({ email, password = "guess", address, cookie, subdomain = "acme" }: Try) =>
  testApp.app.inject({
    method: "POST",
    url: "/api/auth/sign-in",
    headers: {
      host: hostOf(subdomain),
      origin: originOf(subdomain),
      ...(cookie && { cookie }),
    },
    payload: { email, password },
    remoteAddress: address ?? freshAddress(),
  });

async function guessUntilBlocked(email: string) {
  for (let i = 0; i < TRIES; i++) expect((await signIn({ email })).statusCode).toBe(401);
  expect((await signIn({ email })).statusCode).toBe(429);
}

const deviceCookieOf = (res: Awaited<ReturnType<typeof signIn>>) =>
  `cps_device=${res.cookies.find((c) => c.name === "cps_device")!.value}`;

describe("guessing one account's password from many addresses", () => {
  it("is slowed down, even with the right password", async () => {
    const email = demoEmail("admin", "acme");
    await guessUntilBlocked(email.toUpperCase());
    expect((await signIn({ email, password: DEMO_PASSWORD })).statusCode).toBe(429);
  });

  it("does the same for an address without an account, so it gives nothing away", async () => {
    await guessUntilBlocked("nobody@acme.test");
  });

  it("never keeps the owner out of a browser they have used before", async () => {
    const email = demoEmail("client", "acme");
    const cookie = deviceCookieOf(await signIn({ email, password: DEMO_PASSWORD }));
    await guessUntilBlocked(email);
    expect((await signIn({ email, password: DEMO_PASSWORD, cookie })).statusCode).toBe(200);
    expect((await signIn({ email, cookie: "cps_device=made-up" })).statusCode).toBe(429);
  });

  it("doesn't touch the same address at another agency", async () => {
    const email = "shared@example.test";
    await guessUntilBlocked(email);
    expect((await signIn({ email, subdomain: "beta" })).statusCode).toBe(401);
  });
});

describe("many people behind one address", () => {
  it("never use up its tries by signing in", async () => {
    const address = "10.8.8.8";
    const email = demoEmail("director", "acme");
    for (let i = 0; i < TRIES + 2; i++)
      expect((await signIn({ email, password: DEMO_PASSWORD, address })).statusCode).toBe(200);
  });
});

describe("a failed sign-in", () => {
  it("is recorded against the account, with the address it came from", async () => {
    const email = demoEmail("director", "beta");
    await signIn({ email, subdomain: "beta", address: "10.7.7.7" });
    await signIn({ email: "nobody@beta.test", subdomain: "beta" });
    const events = await withTenant(owner.db, await agencyIdOf(testApp.app, "beta"), (tx) =>
      tx.select().from(auditEvents).where(eq(auditEvents.action, "auth.sign_in_failed")),
    );
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({ actorUserId: null, ipAddress: "10.7.7.7" });
  });
});

describe("a browser's own cookie", () => {
  it("is HttpOnly, stored only as a hash, and signs nobody in", async () => {
    const res = await signIn({ email: demoEmail("director", "acme"), password: DEMO_PASSWORD });
    const cookie = res.cookies.find((c) => c.name === "cps_device")!;
    expect(cookie).toMatchObject({ httpOnly: true, sameSite: "Lax", path: "/" });
    const stored = await withTenant(owner.db, await agencyIdOf(testApp.app, "acme"), (tx) =>
      tx.select().from(knownDevices).where(eq(knownDevices.tokenHash, cookie.value)),
    );
    expect(stored).toEqual([]);
    const me = await testApp.app.inject({
      url: "/api/auth/me",
      headers: { host: hostOf("acme"), cookie: `cps_device=${cookie.value}` },
    });
    expect(me.statusCode).toBe(401);
  });
});
