import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createDb, eq, sessions, sql, users, withTenant, type Db } from "@cpsdesk/db";
import {
  freshAddress,
  hostOf,
  originOf,
  signIn,
  staffEmailOf,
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

type Method = "GET" | "POST";

function request(
  method: Method,
  url: string,
  subdomain: string,
  options: { cookie?: string; payload?: object; origin?: string | null } = {},
) {
  const headers: Record<string, string> = { host: hostOf(subdomain) };
  const origin = options.origin === undefined ? originOf(subdomain) : options.origin;
  if (origin) headers.origin = origin;
  if (options.cookie) headers.cookie = options.cookie;
  return testApp.app.inject({
    method,
    url,
    headers,
    payload: options.payload,
    remoteAddress: freshAddress(),
  });
}

const me = (subdomain: string, cookie?: string) =>
  request("GET", "/api/auth/me", subdomain, { cookie });

async function agencyId(subdomain: string): Promise<string> {
  const res = await request("GET", "/api/agency", subdomain);
  return res.json().id;
}

/** Runs SQL as the owner inside one agency, to age sessions or change people. */
async function asOwner<T>(
  subdomain: string,
  work: Parameters<typeof withTenant<T>>[2],
): Promise<T> {
  return withTenant(owner.db, await agencyId(subdomain), work);
}

describe("signing in", () => {
  it("sets an HttpOnly, SameSite=Lax session cookie and returns the person", async () => {
    const res = await request("POST", "/api/auth/sign-in", "acme", {
      payload: { email: " Director@ACME.test ", password: "demo-password-1" },
    });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({ kind: "staff", email: staffEmailOf("acme") });
    const cookie = res.cookies.find((c) => c.name === "cps_session")!;
    expect(cookie).toMatchObject({ httpOnly: true, sameSite: "Lax", path: "/" });
    expect(cookie.value.length).toBeGreaterThanOrEqual(43);
  });

  it("gives the same answer for a wrong password and an unknown email", async () => {
    const wrongPassword = await request("POST", "/api/auth/sign-in", "acme", {
      payload: { email: staffEmailOf("acme"), password: "nope" },
    });
    const unknownEmail = await request("POST", "/api/auth/sign-in", "acme", {
      payload: { email: "nobody@acme.test", password: "nope" },
    });
    expect(wrongPassword.statusCode).toBe(401);
    expect(unknownEmail.json()).toEqual(wrongPassword.json());
  });

  it("does not accept one agency's account on another agency's host", async () => {
    const res = await request("POST", "/api/auth/sign-in", "beta", {
      payload: { email: staffEmailOf("acme"), password: "demo-password-1" },
    });
    expect(res.statusCode).toBe(401);
  });

  it("stores only a hash of the session token", async () => {
    const cookie = await signIn(testApp.app, "acme");
    const token = cookie.split("=")[1]!;
    const stored = await asOwner("acme", (tx) =>
      tx
        .select()
        .from(sessions)
        .where(sql`${sessions.tokenHash} = ${token}`),
    );
    expect(stored).toEqual([]);
  });
});

describe("sessions", () => {
  it("are required for everything that is not public", async () => {
    expect((await request("GET", "/api/clients", "acme")).statusCode).toBe(401);
    expect((await me("acme")).statusCode).toBe(401);
    expect((await request("GET", "/api/agency", "acme")).statusCode).toBe(200);
  });

  it("only work on the agency that issued them", async () => {
    const cookie = await signIn(testApp.app, "acme");
    expect((await me("acme", cookie)).statusCode).toBe(200);
    expect((await me("beta", cookie)).statusCode).toBe(401);
    expect((await request("GET", "/api/clients", "beta", { cookie })).statusCode).toBe(401);
  });

  it("end on sign-out, and the old cookie stops working", async () => {
    const cookie = await signIn(testApp.app, "acme");
    const out = await request("POST", "/api/auth/sign-out", "acme", { cookie });
    expect(out.statusCode).toBe(204);
    expect(out.cookies.find((c) => c.name === "cps_session")?.value).toBe("");
    expect((await me("acme", cookie)).statusCode).toBe(401);
  });

  it("end after 12 hours without a request", async () => {
    const cookie = await signIn(testApp.app, "acme");
    await asOwner("acme", (tx) =>
      tx.update(sessions).set({ lastSeenAt: sql`now() - interval '13 hours'` }),
    );
    expect((await me("acme", cookie)).statusCode).toBe(401);
  });

  it("end at their absolute expiry even when in use", async () => {
    const cookie = await signIn(testApp.app, "beta");
    await asOwner("beta", (tx) =>
      tx.update(sessions).set({ expiresAt: sql`now() - interval '1 second'` }),
    );
    expect((await me("beta", cookie)).statusCode).toBe(401);
  });

  it("end when the person is deactivated", async () => {
    const cookie = await signIn(testApp.app, "beta");
    await asOwner("beta", (tx) => tx.update(users).set({ status: "deactivated" }));
    expect((await me("beta", cookie)).statusCode).toBe(401);
    await asOwner("beta", (tx) => tx.update(users).set({ status: "active" }));
  });
});

describe("changing the password", () => {
  it("needs the current password", async () => {
    const cookie = await signIn(testApp.app, "acme");
    const res = await request("POST", "/api/auth/password", "acme", {
      cookie,
      payload: { currentPassword: "wrong", newPassword: "a-much-longer-password" },
    });
    expect(res.statusCode).toBe(401);
  });

  it.each([
    ["short", "short"],
    ["only spaces", " ".repeat(12)],
  ])("refuses a new password that is %s", async (_, newPassword) => {
    const cookie = await signIn(testApp.app, "acme");
    const res = await request("POST", "/api/auth/password", "acme", {
      cookie,
      payload: { currentPassword: "demo-password-1", newPassword },
    });
    expect(res.statusCode).toBe(400);
  });

  it("ends every other session but keeps the current one", async () => {
    const elsewhere = await signIn(testApp.app, "acme");
    const here = await signIn(testApp.app, "acme");
    const res = await request("POST", "/api/auth/password", "acme", {
      cookie: here,
      payload: { currentPassword: "demo-password-1", newPassword: "a-much-longer-password" },
    });
    expect(res.statusCode).toBe(204);
    expect((await me("acme", here)).statusCode).toBe(200);
    expect((await me("acme", elsewhere)).statusCode).toBe(401);

    const oldPassword = await request("POST", "/api/auth/sign-in", "acme", {
      payload: { email: staffEmailOf("acme"), password: "demo-password-1" },
    });
    expect(oldPassword.statusCode).toBe(401);
    await signIn(testApp.app, "acme", "a-much-longer-password");

    const [director] = await asOwner("acme", (tx) =>
      tx
        .select()
        .from(users)
        .where(eq(users.email, staffEmailOf("acme"))),
    );
    expect(director!.passwordHash).toMatch(/^\$argon2id\$/);
  });
});

describe("sign-in rate limit", () => {
  it("stops guessing after 10 tries from one address, whichever accounts they aim at", async () => {
    const attempt = (n: number) =>
      testApp.app.inject({
        method: "POST",
        url: "/api/auth/sign-in",
        headers: { host: hostOf("beta"), origin: originOf("beta") },
        payload: { email: `guess-${n}@beta.test`, password: "guess" },
        remoteAddress: "10.9.9.9",
      });
    const statuses: number[] = [];
    for (let i = 0; i < 11; i++) statuses.push((await attempt(i)).statusCode);
    expect(statuses.slice(0, 10).every((s) => s === 401)).toBe(true);
    expect(statuses[10]).toBe(429);
  });
});

describe("cross-site request forgery", () => {
  it("refuses writes without an Origin header", async () => {
    const cookie = await signIn(testApp.app, "beta");
    const res = await request("POST", "/api/clients", "beta", {
      cookie,
      origin: null,
      payload: { name: "X" },
    });
    expect(res.statusCode).toBe(403);
  });

  it("refuses writes from another site or another agency's subdomain", async () => {
    const cookie = await signIn(testApp.app, "beta");
    for (const origin of ["https://evil.example", originOf("acme")]) {
      const res = await request("POST", "/api/clients", "beta", {
        cookie,
        origin,
        payload: { name: "X" },
      });
      expect(res.statusCode, origin).toBe(403);
    }
  });
});

it("leaves pilot and OAuth routes unregistered by default", async () => {
  for (const url of [
    "/api/mcp",
    "/api/oauth/authorize",
    "/api/oauth/connect/example",
    "/.well-known/oauth-protected-resource/api/mcp",
    "/.well-known/oauth-authorization-server",
  ]) {
    expect((await testApp.app.inject({ url, headers: { host: hostOf("acme") } })).statusCode).toBe(
      404,
    );
  }
  for (const url of ["/api/mcp", "/api/oauth/token", "/api/oauth/revoke"]) {
    expect(
      (await testApp.app.inject({ method: "POST", url, headers: { host: hostOf("acme") } }))
        .statusCode,
    ).toBe(404);
  }
});
