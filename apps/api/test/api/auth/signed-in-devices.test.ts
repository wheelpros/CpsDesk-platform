import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createDb, demoEmail, oauthGrants, withTenant, type Db } from "@cpsdesk/db";
import { hashToken, newToken } from "../../../src/core/auth/tokens";
import { agencyIdOf, caller, signInAs } from "../support/people";
import { hostOf, signIn, startTestApp, type TestApp } from "../support/test-app";

let testApp: TestApp;
let owner: { db: Db; pool: { end: () => Promise<void> } };
let call: ReturnType<typeof caller>;

beforeAll(async () => {
  testApp = await startTestApp();
  owner = createDb(testApp.database.ownerUrl, 1);
  call = caller(testApp.app);
}, 120_000);

afterAll(async () => {
  await owner?.pool.end();
  await testApp?.close();
});

const devicesOf = async (cookie: string) =>
  (await call(cookie, "GET", "/api/me/devices")).json().items as {
    id: string;
    isCurrent: boolean;
    connectedApps: number;
  }[];
const currentOf = async (cookie: string) => (await devicesOf(cookie)).find((d) => d.isCurrent)!;
const statusOfMe = async (cookie: string) => (await call(cookie, "GET", "/api/auth/me")).statusCode;

describe("signed-in devices", () => {
  it("lists only the person's own, and marks the one asking", async () => {
    const director = await signIn(testApp.app, "acme");
    const client = await signInAs(testApp.app, "client");
    const mine = await devicesOf(director);
    expect(mine.filter((d) => d.isCurrent)).toHaveLength(1);
    const theirs = await currentOf(client);
    expect(mine.map((d) => d.id)).not.toContain(theirs.id);
  });

  it("names the browser and never sends its address or token", async () => {
    const res = await testApp.app.inject({
      url: "/api/me/devices",
      headers: { host: hostOf("acme"), cookie: await signIn(testApp.app, "acme") },
    });
    expect(Object.keys(res.json().items[0]).sort()).toEqual(
      ["browser", "connectedApps", "id", "isCurrent", "lastSeenAt", "signedInAt", "system"].sort(),
    );
  });

  it("signs another device out at once, and leaves this one in", async () => {
    const here = await signIn(testApp.app, "acme");
    const there = await signIn(testApp.app, "acme");
    const { id } = await currentOf(there);
    expect((await call(here, "DELETE", `/api/me/devices/${id}`)).statusCode).toBe(204);
    expect(await statusOfMe(there)).toBe(401);
    expect(await statusOfMe(here)).toBe(200);
    expect((await call(here, "DELETE", `/api/me/devices/${id}`)).statusCode).toBe(404);
  });

  it("won't sign out someone else's device, or a malformed id", async () => {
    const director = await signIn(testApp.app, "acme");
    const client = await signInAs(testApp.app, "client");
    const { id } = await currentOf(client);
    expect((await call(director, "DELETE", `/api/me/devices/${id}`)).statusCode).toBe(404);
    expect((await call(director, "DELETE", "/api/me/devices/nope")).statusCode).toBe(404);
    expect(await statusOfMe(client)).toBe(200);
  });

  it("counts the apps that signing it out would disconnect", async () => {
    const cookie = await signIn(testApp.app, "acme", undefined, demoEmail("admin", "acme"));
    const { id } = await currentOf(cookie);
    const agencyId = await agencyIdOf(testApp.app, "acme");
    await withTenant(owner.db, agencyId, (tx) =>
      tx.insert(oauthGrants).values({
        agencyId,
        sessionId: id,
        providerHash: hashToken(newToken()),
        applicationId: "cpsdesk-claude",
        consent: {},
        expiresAt: new Date(Date.now() + 60_000),
      }),
    );
    expect(await currentOf(cookie)).toMatchObject({ connectedApps: 1 });
  });
});
