import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  accountTokens,
  createDb,
  eq,
  knownDevices,
  oauthGrants,
  oauthLogins,
  sessions,
  signUpRequests,
  users,
  withTenant,
  type Db,
  type TenantTx,
} from "@cpsdesk/db";
import { ExpiredRecordsService } from "../../../src/core/auth/retention/expired-records.service";
import { hashToken, newToken } from "../../../src/core/auth/tokens";
import { agencyIdOf } from "../support/people";
import { startTestApp, type TestApp } from "../support/test-app";

const DAY_MS = 24 * 60 * 60 * 1000;
const daysAgo = (days: number) => new Date(Date.now() - days * DAY_MS);
const secret = () => hashToken(newToken());

let testApp: TestApp;
let owner: { db: Db; pool: { end: () => Promise<void> } };
let agencyId: string;
let userId: string;

beforeAll(async () => {
  testApp = await startTestApp();
  owner = createDb(testApp.database.ownerUrl, 1);
  agencyId = await agencyIdOf(testApp.app, "acme");
  [{ userId }] = (await asAgency((tx) =>
    tx.select({ userId: users.id }).from(users).where(eq(users.email, "director@acme.test")),
  )) as [{ userId: string }];
}, 120_000);

afterAll(async () => {
  await owner?.pool.end();
  await testApp?.close();
});

const asAgency = <T>(work: (tx: TenantTx) => Promise<T>) => withTenant(owner.db, agencyId, work);
const removeExpired = () => testApp.app.get(ExpiredRecordsService).run();

async function session(ended: { expiresAt: Date; revokedAt?: Date }) {
  const [row] = await asAgency((tx) =>
    tx
      .insert(sessions)
      .values({ agencyId, userId, tokenHash: secret(), ...ended })
      .returning({ id: sessions.id }),
  );
  return row!.id;
}

async function connectApp(sessionId: string, expiresAt: Date) {
  await asAgency((tx) =>
    tx.insert(oauthGrants).values({
      agencyId,
      sessionId,
      providerHash: secret(),
      applicationId: "cpsdesk-claude",
      consent: {},
      createdAt: daysAgo(60),
      expiresAt,
    }),
  );
}

describe("clearing expired sign-in records", () => {
  it("removes sessions a month after they ended, but not one a connected app still uses", async () => {
    const live = await session({ expiresAt: daysAgo(-5) });
    const recent = await session({ expiresAt: daysAgo(10) });
    const old = await session({ expiresAt: daysAgo(40) });
    const signedOut = await session({ expiresAt: daysAgo(35), revokedAt: daysAgo(36) });
    const inUse = await session({ expiresAt: daysAgo(40) });
    await connectApp(inUse, daysAgo(-20));
    const wasInUse = await session({ expiresAt: daysAgo(40) });
    await connectApp(wasInUse, daysAgo(2));

    await removeExpired();

    const left = (await asAgency((tx) => tx.select({ id: sessions.id }).from(sessions))).map(
      (row) => row.id,
    );
    expect(left).toEqual(expect.arrayContaining([live, recent, inUse]));
    for (const id of [old, signedOut, wasInUse]) expect(left).not.toContain(id);
  });

  it("removes old links, Google attempts, declined sign-ups and unseen browsers", async () => {
    const link = (expiresAt: Date) => ({
      agencyId,
      userId,
      purpose: "password_reset" as const,
      tokenHash: secret(),
      expiresAt,
    });
    const attempt = (expiresAt: Date) => ({
      agencyId,
      provider: "google" as const,
      stateHash: secret(),
      browserHash: secret(),
      codeVerifier: "v",
      nonce: "n",
      returnOrigin: "http://acme.cpsdesk.test",
      redirectPath: "/",
      expiresAt,
    });
    const signUp = (email: string, status: "pending" | "declined", decidedAt: Date | null) => ({
      agencyId,
      name: "N",
      email,
      companyName: "C",
      locale: "en" as const,
      status,
      decidedAt,
      createdAt: daysAgo(200),
    });
    const browser = (lastSeenAt: Date) => ({ agencyId, userId, tokenHash: secret(), lastSeenAt });
    await asAgency(async (tx) => {
      await tx.delete(accountTokens);
      await tx.delete(signUpRequests);
      await tx.delete(knownDevices);
      await tx.insert(accountTokens).values([link(daysAgo(40)), link(daysAgo(3))]);
      await tx.insert(oauthLogins).values([attempt(daysAgo(2)), attempt(daysAgo(0.5))]);
      await tx
        .insert(signUpRequests)
        .values([
          signUp("old@x.test", "declined", daysAgo(100)),
          signUp("recent@x.test", "declined", daysAgo(10)),
          signUp("waiting@x.test", "pending", null),
        ]);
      await tx.insert(knownDevices).values([browser(daysAgo(400)), browser(daysAgo(100))]);
    });

    await removeExpired();

    const left = await asAgency(async (tx) => ({
      links: await tx.select().from(accountTokens),
      attempts: await tx.select().from(oauthLogins),
      signUps: await tx.select().from(signUpRequests),
      browsers: await tx.select().from(knownDevices),
    }));
    expect(left.links).toHaveLength(1);
    expect(left.attempts).toHaveLength(1);
    expect(left.signUps.map((row) => row.email).sort()).toEqual([
      "recent@x.test",
      "waiting@x.test",
    ]);
    expect(left.browsers).toHaveLength(1);
  });
});
