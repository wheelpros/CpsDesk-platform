import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  accountTokens,
  createDb,
  demoEmail,
  inviteeEmail,
  sql,
  users,
  eq,
  withTenant,
  type Db,
} from "@cpsdesk/db";
import { joinedThroughGoogle } from "../support/google-only";
import { invitationToken } from "../support/invitation-link";
import { agencyIdOf } from "../support/people";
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
const directors: Record<string, string> = {};

beforeAll(async () => {
  testApp = await startTestApp();
  owner = createDb(testApp.database.ownerUrl, 1);
  directors.acme = await signIn(testApp.app, "acme");
  directors.beta = await signIn(testApp.app, "beta");
}, 120_000);

afterAll(async () => {
  await owner?.pool.end();
  await testApp?.close();
});

const post = (subdomain: string, url: string, payload: object, cookie?: string) =>
  testApp.app.inject({
    method: "POST",
    url,
    headers: { host: hostOf(subdomain), origin: originOf(subdomain), ...(cookie && { cookie }) },
    payload,
    remoteAddress: freshAddress(),
  });

async function staffIdOf(subdomain: string, email: string): Promise<string> {
  const people = await asOwner(subdomain, (tx) =>
    tx.select({ id: users.id }).from(users).where(eq(users.email, email)),
  );
  return people[0]!.id;
}

const invite = (subdomain: string, id: string, cookie = directors[subdomain]) =>
  post(subdomain, `/api/settings/staff/${id}/invitation`, {}, cookie);

async function tokenFor(subdomain: string, email: string): Promise<string> {
  // An earlier test's invitation would still be inside its one-minute wait.
  await asOwner(subdomain, (tx) =>
    tx.update(accountTokens).set({ createdAt: sql`now() - interval '2 minutes'` }),
  );
  return invitationToken(testApp, directors[subdomain]!, subdomain, email);
}

async function asOwner<T>(subdomain: string, work: Parameters<typeof withTenant<T>>[2]) {
  const res = await testApp.app.inject({
    method: "GET",
    url: "/api/agency",
    headers: { host: hostOf(subdomain) },
  });
  return withTenant(owner.db, res.json().id, work);
}

describe("sending an invitation", () => {
  it("emails the invitee a link that names who invited them", async () => {
    await tokenFor("acme", inviteeEmail("acme"));
    const mail = testApp.mail.lastTo(inviteeEmail("acme"))!;
    expect(mail.subject).toBe("You're invited to Acme Agency");
    expect(mail.text).toContain("Acme Director invited you");
    expect(mail.text).toMatch(/https:\/\/acme\.cpsdesk\.test\/accept-invitation#token=/);
  });

  it("is for the Director only, for now", async () => {
    const admin = await signIn(testApp.app, "acme", undefined, demoEmail("super_admin", "acme"));
    const id = await staffIdOf("acme", inviteeEmail("acme"));
    expect((await invite("acme", id, admin)).statusCode).toBe(403);
    expect((await invite("acme", id, "")).statusCode).toBe(401);
  });

  it("refuses someone who already has a password", async () => {
    const res = await invite("acme", await staffIdOf("acme", demoEmail("admin", "acme")));
    expect(res.statusCode).toBe(409);
  });

  it("refuses someone who already joined through Google", async () => {
    const email = demoEmail("account_manager", "acme");
    await joinedThroughGoogle(owner.db, await agencyIdOf(testApp.app, "acme"), email);
    expect((await invite("acme", await staffIdOf("acme", email))).statusCode).toBe(409);
  });

  it("can't reach another agency's people", async () => {
    const theirs = await staffIdOf("beta", inviteeEmail("beta"));
    for (const id of [theirs, crypto.randomUUID(), "nobody"]) {
      expect((await invite("acme", id)).statusCode, id).toBe(404);
    }
  });
});

describe("accepting an invitation", () => {
  it("shows who it is for, then sets the name and password and signs the person in", async () => {
    const token = await tokenFor("beta", inviteeEmail("beta"));
    const details = await post("beta", "/api/invitations/check", { token });
    expect(details.json()).toEqual({
      email: inviteeEmail("beta"),
      name: "نادية الموظفة الجديدة",
      invitedBy: "مدير بيتا",
    });

    const accepted = await post("beta", "/api/invitations/accept", {
      token,
      name: "نادية",
      password: "my-first-passphrase",
    });
    expect(accepted.statusCode).toBe(200);
    expect(accepted.json()).toMatchObject({ name: "نادية", email: inviteeEmail("beta") });
    const cookie = accepted.cookies.find((c) => c.name === "cps_session")!;
    const me = await testApp.app.inject({
      method: "GET",
      url: "/api/auth/me",
      headers: { host: hostOf("beta"), cookie: `cps_session=${cookie.value}` },
    });
    expect(me.statusCode).toBe(200);
    await signIn(testApp.app, "beta", "my-first-passphrase", inviteeEmail("beta"));

    const again = await post("beta", "/api/invitations/accept", {
      token,
      name: "Someone else",
      password: "another-passphrase",
    });
    expect(again.statusCode).toBe(410);
  });

  it("refuses an expired invitation", async () => {
    await asOwner("acme", (tx) =>
      tx
        .update(users)
        .set({ passwordHash: null })
        .where(eq(users.email, inviteeEmail("acme"))),
    );
    const token = await tokenFor("acme", inviteeEmail("acme"));
    await asOwner("acme", (tx) =>
      tx.update(accountTokens).set({ expiresAt: sql`now() - interval '1 second'` }),
    );
    expect((await post("acme", "/api/invitations/check", { token })).statusCode).toBe(410);
  });

  it("isn't accepted as a password reset link, or the other way round", async () => {
    const token = await tokenFor("acme", inviteeEmail("acme"));
    expect((await post("acme", "/api/auth/password-reset/check", { token })).statusCode).toBe(410);
  });
});
