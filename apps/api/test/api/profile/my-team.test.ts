import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { accountTokens, createDb, sql, users, withTenant, type Db } from "@cpsdesk/db";
import { joinedThroughGoogle } from "../support/google-only";
import { agencyIdOf, caller, signInAs } from "../support/people";
import { hostOf, originOf, signIn, startTestApp, type TestApp } from "../support/test-app";

let testApp: TestApp;
let ownerDb: { db: Db; pool: { end: () => Promise<void> } };
let acmeId: string;
let call: ReturnType<typeof caller>;
let owner: string;
let teammate: string;

beforeAll(async () => {
  testApp = await startTestApp();
  ownerDb = createDb(testApp.database.ownerUrl, 1);
  acmeId = await agencyIdOf(testApp.app, "acme");
  call = caller(testApp.app);
  owner = await signInAs(testApp.app, "client");
  teammate = await signIn(testApp.app, "acme", undefined, "teammate@acme.test");
}, 120_000);

afterAll(async () => {
  await ownerDb?.pool.end();
  await testApp?.close();
});

type Team = {
  people: {
    id: string;
    email: string;
    jobTitle: string | null;
    isOwner: boolean;
    isYou: boolean;
  }[];
  invites: { id: string; email: string; expired: boolean }[];
  seatsUsed: number;
  seatLimit: number;
};

const team = async (cookie = owner): Promise<Team> =>
  (await call(cookie, "GET", "/api/me/team")).json();
const invite = (email: string, cookie = owner, jobTitle?: string) =>
  call(cookie, "POST", "/api/me/team/invites", { email, jobTitle });

async function linkSentTo(email: string): Promise<string> {
  await testApp.mailSettled();
  return /#token=([\w-]{43})/.exec(testApp.mail.lastTo(email)!.text)![1]!;
}

async function inviteIdOf(email: string): Promise<string> {
  return (await team()).invites.find((i) => i.email === email)!.id;
}

describe("a client's team", () => {
  it("shows everyone at the company, and how many places are used", async () => {
    const mine = await team();
    expect(mine).toMatchObject({ seatsUsed: 1, seatLimit: 4, invites: [] });
    expect(mine.people.map((p) => [p.email, p.isOwner, p.isYou])).toEqual([
      ["client@acme.test", true, true],
      ["teammate@acme.test", false, false],
    ]);
  });

  it("counts a teammate who joined through Google as joined, not as a pending invitation", async () => {
    const email = "gina@northwind.test";
    const invited = (await invite(email)).json() as Team;
    const { id } = invited.invites.find((i) => i.email === email)!;
    await joinedThroughGoogle(ownerDb.db, acmeId, email);

    const now = await team();
    expect(now.people.map((p) => p.email)).toContain(email);
    expect(now.invites).toEqual([]);
    expect(now.seatsUsed).toBe(2);
    const invitePath = `/api/me/team/invites/${id}`;
    expect((await call(owner, "POST", `${invitePath}/resend`)).statusCode).toBe(404);
    expect((await call(owner, "DELETE", invitePath)).statusCode).toBe(404);

    const removed = await call(owner, "DELETE", `/api/me/team/${id}`);
    expect(removed.statusCode, removed.body).toBe(200);
    expect(removed.json().seatsUsed).toBe(1);
  });

  it("is the owner's alone", async () => {
    const director = await signIn(testApp.app, "acme");
    for (const cookie of [teammate, director]) {
      expect((await call(cookie, "GET", "/api/me/team")).statusCode).toBe(403);
    }
  });
});

describe("inviting a teammate", () => {
  it("emails a three-day link that sets them up on the company's account", async () => {
    const res = await invite("leo@northwind.test", owner, "Head of design");
    expect(res.statusCode).toBe(200);
    expect(res.json().invites).toEqual([
      expect.objectContaining({
        email: "leo@northwind.test",
        jobTitle: "Head of design",
        expired: false,
      }),
    ]);
    expect(res.json().seatsUsed).toBe(2);

    const token = await linkSentTo("leo@northwind.test");
    const [link] = await withTenant(ownerDb.db, acmeId, (tx) =>
      tx
        .select()
        .from(accountTokens)
        .where(sql`${accountTokens.purpose} = 'invite'`),
    );
    const days = (link!.expiresAt.getTime() - link!.createdAt.getTime()) / 86_400_000;
    expect(Math.round(days)).toBe(3);

    const accepted = await testApp.app.inject({
      method: "POST",
      url: "/api/invitations/accept",
      headers: { host: hostOf("acme"), origin: originOf("acme") },
      payload: { token, name: "Leo Grant", password: "leo-passphrase-123" },
    });
    expect(accepted.statusCode).toBe(200);
    expect(accepted.json()).toMatchObject({ kind: "client", name: "Leo Grant" });
    const after = await team();
    const leo = after.people.find((p) => p.email === "leo@northwind.test");
    expect(leo?.jobTitle).toBe("Head of design");
    expect(after.invites).toEqual([]);
  });

  it("is the owner's to do", async () => {
    expect((await invite("someone@northwind.test", teammate)).statusCode).toBe(403);
  });

  it("won't invite an address that already has an account here", async () => {
    expect((await invite("director@acme.test")).statusCode).toBe(409);
  });

  it("stops at four teammates, counting live invitations, and an expired one frees a place", async () => {
    const before = (await team()).seatsUsed;
    for (let i = before; i < 4; i++) {
      expect((await invite(`fill-${i}@northwind.test`)).statusCode).toBe(200);
    }
    const full = await invite("one-too-many@northwind.test");
    expect(full.statusCode).toBe(409);

    // Let one link run out: its place comes back, and resending must then fit again.
    const lapsed = "fill-3@northwind.test";
    await withTenant(ownerDb.db, acmeId, (tx) =>
      tx.execute(sql`update account_tokens set expires_at = now() - interval '1 minute'
        where user_id = (select id from users where email = ${lapsed})`),
    );
    const now = await team();
    expect(now.invites.find((i) => i.email === lapsed)!.expired).toBe(true);
    expect(now.seatsUsed).toBe(3);
    expect((await invite("takes-the-place@northwind.test")).statusCode).toBe(200);
    const resend = await call(
      owner,
      "POST",
      `/api/me/team/invites/${await inviteIdOf(lapsed)}/resend`,
    );
    expect(resend.statusCode).toBe(409);
  });
});

describe("managing invitations and teammates", () => {
  it("resends a link, and only the newest one works", async () => {
    const email = "takes-the-place@northwind.test";
    const first = await linkSentTo(email);
    const res = await call(owner, "POST", `/api/me/team/invites/${await inviteIdOf(email)}/resend`);
    expect(res.statusCode).toBe(200);
    const second = await linkSentTo(email);
    expect(second).not.toBe(first);
    const check = (token: string) =>
      testApp.app.inject({
        method: "POST",
        url: "/api/invitations/check",
        headers: { host: hostOf("acme"), origin: originOf("acme") },
        payload: { token },
      });
    expect((await check(first)).statusCode).toBe(410);
    expect((await check(second)).statusCode).toBe(200);
  });

  it("revokes an invitation, freeing its place", async () => {
    const before = (await team()).seatsUsed;
    const id = await inviteIdOf("fill-2@northwind.test");
    const res = await call(owner, "DELETE", `/api/me/team/invites/${id}`);
    expect(res.statusCode).toBe(200);
    expect(res.json().seatsUsed).toBe(before - 1);
    expect((await call(owner, "DELETE", `/api/me/team/invites/${id}`)).statusCode).toBe(404);
  });

  it("removes a teammate, who can't sign in afterwards", async () => {
    const leo = (await team()).people.find((p) => p.email === "leo@northwind.test")!;
    const res = await call(owner, "DELETE", `/api/me/team/${leo.id}`);
    expect(res.statusCode).toBe(200);
    const [gone] = await withTenant(ownerDb.db, acmeId, (tx) =>
      tx
        .select()
        .from(users)
        .where(sql`${users.id} = ${leo.id}`),
    );
    expect(gone).toBeUndefined();
  });

  it("won't let the owner remove themself, or a teammate act on the team", async () => {
    const self = (await team()).people.find((p) => p.isYou)!;
    expect((await call(owner, "DELETE", `/api/me/team/${self.id}`)).statusCode).toBe(404);
    const anyone = (await team()).people.find((p) => !p.isOwner)!;
    expect((await call(teammate, "DELETE", `/api/me/team/${anyone.id}`)).statusCode).toBe(403);
  });
});
