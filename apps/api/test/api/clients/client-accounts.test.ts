import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  accountTokens,
  clientAccounts,
  createDb,
  eq,
  users,
  withTenant,
  type Db,
} from "@cpsdesk/db";
import { hash } from "@node-rs/argon2";
import { uploadLogo } from "../support/company-logo";
import { joinedThroughGoogle } from "../support/google-only";
import { agencyIdOf, caller, signInAs } from "../support/people";
import {
  freshAddress,
  hostOf,
  originOf,
  signIn,
  startTestApp,
  type TestApp,
} from "../support/test-app";

const PASSWORD = "teammate-passphrase-1";

let testApp: TestApp;
let owner: { db: Db; pool: { end: () => Promise<void> } };
let acmeId: string;
let call: ReturnType<typeof caller>;
let director: string;
let manager: string;
let passwordHash: string;
let counter = 0;

beforeAll(async () => {
  testApp = await startTestApp();
  owner = createDb(testApp.database.ownerUrl, 1);
  acmeId = await agencyIdOf(testApp.app, "acme");
  call = caller(testApp.app);
  director = await signIn(testApp.app, "acme");
  manager = await signInAs(testApp.app, "account_manager");
  passwordHash = await hash(PASSWORD);
}, 120_000);

afterAll(async () => {
  await owner?.pool.end();
  await testApp?.close();
});

interface Made {
  id: string;
  ownerId: string;
  ownerEmail: string;
  teammates: { id: string; email: string }[];
}

/** A client account with an owner, some teammates and some live invitations. */
async function account(name: string, { teammates = 0, invited = 0 } = {}): Promise<Made> {
  const tag = ++counter;
  return withTenant(owner.db, acmeId, async (tx) => {
    const [made] = await tx.insert(clientAccounts).values({ agencyId: acmeId, name }).returning();
    const person = async (label: string, joined: boolean) => {
      const [row] = await tx
        .insert(users)
        .values({
          agencyId: acmeId,
          kind: "client",
          clientAccountId: made!.id,
          email: `${label}-${tag}@accounts.test`,
          name: `${label} ${tag}`,
          passwordHash: joined ? passwordHash : null,
        })
        .returning();
      if (!joined) {
        await tx.insert(accountTokens).values({
          agencyId: acmeId,
          userId: row!.id,
          purpose: "invite",
          tokenHash: crypto.randomUUID(),
          expiresAt: new Date(Date.now() + 86_400_000),
        });
      }
      return row!;
    };
    const ownerRow = await person("owner", true);
    await tx
      .update(clientAccounts)
      .set({ ownerUserId: ownerRow.id })
      .where(eq(clientAccounts.id, made!.id));
    const mates = [];
    for (let i = 0; i < teammates; i++) mates.push(await person(`mate${i}`, true));
    for (let i = 0; i < invited; i++) await person(`invited${i}`, false);
    return {
      id: made!.id,
      ownerId: ownerRow.id,
      ownerEmail: ownerRow.email,
      teammates: mates.map((m) => ({ id: m.id, email: m.email })),
    };
  });
}

const profile = async (id: string) => (await call(director, "GET", `/api/clients/${id}`)).json();

function signInStatus(email: string) {
  return testApp.app
    .inject({
      method: "POST",
      url: "/api/auth/sign-in",
      headers: { host: hostOf("acme"), origin: originOf("acme") },
      payload: { email, password: PASSWORD },
      remoteAddress: freshAddress(),
    })
    .then((res) => res.statusCode);
}

describe("removing someone from a client's account", () => {
  it("takes away their access straight away", async () => {
    const made = await account("Removal Co", { teammates: 1 });
    const mate = made.teammates[0]!;
    expect(await signInStatus(mate.email)).toBe(200);
    const res = await call(manager, "DELETE", `/api/clients/${made.id}/people/${mate.id}`);
    // The manager isn't on this client's team.
    expect(res.statusCode).toBe(404);
    const removed = await call(director, "DELETE", `/api/clients/${made.id}/people/${mate.id}`);
    expect(removed.statusCode).toBe(204);
    expect(await signInStatus(mate.email)).toBe(401);
    expect((await profile(made.id)).people).toHaveLength(1);
  });

  it("won't remove the owner", async () => {
    const made = await account("Owner Stays Co");
    const res = await call(director, "DELETE", `/api/clients/${made.id}/people/${made.ownerId}`);
    expect(res.statusCode).toBe(409);
  });

  it("needs clients.edit", async () => {
    const made = await account("Needs Edit Co", { teammates: 1 });
    const superAdmin = await signInAs(testApp.app, "super_admin");
    const res = await call(
      superAdmin,
      "DELETE",
      `/api/clients/${made.id}/people/${made.teammates[0]!.id}`,
    );
    expect(res.statusCode).toBe(403);
  });
});

describe("changing a client's owner", () => {
  it("hands the account to a teammate, typed OWNER, and keeps the old owner on", async () => {
    const made = await account("Handover Co", { teammates: 1 });
    const contacts = { phone: "+44 20 7946 1111", whatsapp: "+44 7700 900111" };
    const edit = await call(director, "PATCH", `/api/clients/${made.id}`, {
      company: "Handover Co",
      website: "",
      description: "",
      ...contacts,
    });
    expect(edit.statusCode).toBe(200);
    const mate = made.teammates[0]!;
    const untyped = await call(director, "POST", `/api/clients/${made.id}/owner`, {
      personId: mate.id,
      confirm: "owner",
    });
    expect(untyped.statusCode).toBe(400);
    const res = await call(director, "POST", `/api/clients/${made.id}/owner`, {
      personId: mate.id,
      confirm: "OWNER",
    });
    expect(res.statusCode).toBe(204);
    const after = await profile(made.id);
    expect(after).toMatchObject(contacts);
    expect(after.owner.email).toBe(mate.email);
    expect(after.people[0]).toMatchObject({ email: mate.email, isOwner: true });
    expect(after.people).toContainEqual(
      expect.objectContaining({ email: made.ownerEmail, isOwner: false, status: "active" }),
    );
    expect(await signInStatus(made.ownerEmail)).toBe(200);
  });

  it("can go to a teammate who joined through Google", async () => {
    const made = await account("Google Handover Co", { teammates: 1 });
    const mate = made.teammates[0]!;
    await joinedThroughGoogle(owner.db, acmeId, mate.email);
    const res = await call(director, "POST", `/api/clients/${made.id}/owner`, {
      personId: mate.id,
      confirm: "OWNER",
    });
    expect(res.statusCode, res.body).toBe(204);
    expect((await profile(made.id)).people[0]).toMatchObject({
      email: mate.email,
      isOwner: true,
      status: "active",
    });
  });

  it("only goes to someone who has set up their account", async () => {
    const made = await account("Not Yet Co", { invited: 1 });
    const people = (await profile(made.id)).people;
    const invited = people.find((p: { status: string }) => p.status === "invited");
    const res = await call(director, "POST", `/api/clients/${made.id}/owner`, {
      personId: invited.id,
      confirm: "OWNER",
    });
    expect(res.statusCode).toBe(409);
  });

  it("won't take someone from another account", async () => {
    const made = await account("Mine Co");
    const other = await account("Theirs Co", { teammates: 1 });
    const res = await call(director, "POST", `/api/clients/${made.id}/owner`, {
      personId: other.teammates[0]!.id,
      confirm: "OWNER",
    });
    expect(res.statusCode).toBe(404);
  });

  it("is for clients.manage_accounts only", async () => {
    const res = await call(manager, "POST", `/api/clients/${crypto.randomUUID()}/owner`, {
      personId: crypto.randomUUID(),
      confirm: "OWNER",
    });
    expect(res.statusCode).toBe(403);
  });
});

it("returns 404 for both retired merge routes and leaves both accounts intact", async () => {
  const target = await account("Same Company");
  const source = await account("Same Company", { teammates: 1 });
  const sourceOwner = await signIn(testApp.app, "acme", PASSWORD, source.ownerEmail);
  const logo = await uploadLogo(testApp.app, sourceOwner);
  expect(logo.statusCode).toBe(200);

  const beforeTarget = await profile(target.id);
  const beforeSource = await profile(source.id);
  expect(beforeTarget).toMatchObject({ id: target.id, logoUrl: null });
  expect(beforeSource).toMatchObject({ id: source.id, logoUrl: logo.json().logoUrl });
  expect(beforeSource.logoUrl).toContain(`/api/companies/${source.id}/logo`);

  const url = `/api/clients/${target.id}`;
  const preview = await call(director, "GET", `${url}/merge-preview?from=${source.id}`);
  const merge = await call(director, "POST", `${url}/merge`, { from: source.id, confirm: "MERGE" });

  for (const response of [preview, merge]) {
    expect(response.statusCode).toBe(404);
    expect(response.json()).toMatchObject({ error: { code: "not_found" } });
  }
  expect(await profile(target.id)).toEqual(beforeTarget);
  expect(await profile(source.id)).toEqual(beforeSource);
});
