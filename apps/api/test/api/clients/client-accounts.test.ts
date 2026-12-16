import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  accountTokens,
  clientAccounts,
  clientLogos,
  clientNotes,
  clientStaff,
  createDb,
  eq,
  sql,
  users,
  withTenant,
  type Db,
} from "@cpsdesk/db";
import { hash } from "@node-rs/argon2";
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
    expect(after.owner.email).toBe(mate.email);
    expect(after.people[0]).toMatchObject({ email: mate.email, isOwner: true });
    expect(after.people).toContainEqual(
      expect.objectContaining({ email: made.ownerEmail, isOwner: false, status: "active" }),
    );
    expect(await signInStatus(made.ownerEmail)).toBe(200);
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

describe("merging two client accounts", () => {
  it("previews what moves and whether the names differ", async () => {
    const target = await account("Preview Target");
    const source = await account("Preview Source", { teammates: 1 });
    const res = await call(
      director,
      "GET",
      `/api/clients/${target.id}/merge-preview?from=${source.id}`,
    );
    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({
      source: { id: source.id, ownerEmail: source.ownerEmail },
      target: { id: target.id },
      moves: { people: 2, staff: 0, notes: 0 },
      namesDiffer: true,
      fits: true,
    });
  });

  it("moves people, staff and notes over, typed MERGE, and deletes the other account", async () => {
    const target = await account("Merge Me");
    const source = await account("merge me ", { teammates: 1 });
    const [directorRow] = await withTenant(owner.db, acmeId, (tx) =>
      tx
        .select()
        .from(users)
        .where(sql`${users.email} = 'director@acme.test'`),
    );
    await withTenant(owner.db, acmeId, async (tx) => {
      await tx
        .insert(clientStaff)
        .values({ agencyId: acmeId, clientAccountId: source.id, userId: directorRow!.id });
      for (const [accountId, body] of [
        [target.id, "Target note"],
        [source.id, "Source note"],
      ] as const) {
        await tx.insert(clientNotes).values({
          agencyId: acmeId,
          clientAccountId: accountId,
          authorUserId: directorRow!.id,
          body,
        });
      }
      await tx.insert(clientLogos).values({
        agencyId: acmeId,
        clientAccountId: source.id,
        contentType: "image/webp",
        content: Buffer.from("logo"),
        sha256: "a".repeat(64),
      });
    });
    const preview = await call(
      director,
      "GET",
      `/api/clients/${target.id}/merge-preview?from=${source.id}`,
    );
    expect(preview.json().namesDiffer).toBe(false);

    const res = await call(director, "POST", `/api/clients/${target.id}/merge`, {
      from: source.id,
      confirm: "MERGE",
    });
    expect(res.statusCode).toBe(204);
    const merged = await profile(target.id);
    expect(merged.owner.email).toBe(target.ownerEmail);
    expect(merged.people.map((p: { email: string }) => p.email).sort()).toEqual(
      [target.ownerEmail, source.ownerEmail, source.teammates[0]!.email].sort(),
    );
    expect(merged.note).toBe("Target note\n\nSource note");
    expect(merged.logoUrl).toBe(`/api/companies/${target.id}/logo?v=${"a".repeat(16)}`);
    expect((await call(director, "GET", `/api/clients/${source.id}`)).statusCode).toBe(404);
    const team = (await call(director, "GET", `/api/clients/${target.id}/staff`)).json();
    expect(team.columns.flatMap((c: { members: unknown[] }) => c.members)).toEqual([]);
    const staffRows = await withTenant(owner.db, acmeId, (tx) =>
      tx.select().from(clientStaff).where(eq(clientStaff.clientAccountId, target.id)),
    );
    expect(staffRows.map((r) => r.userId)).toEqual([directorRow!.id]);
    expect(await signInStatus(source.teammates[0]!.email)).toBe(200);
  });

  it("keeps one account manager: the target's own, or the other account's when it has none", async () => {
    const staff = await withTenant(owner.db, acmeId, (tx) =>
      tx
        .select()
        .from(users)
        .where(
          sql`${users.email} in ('account-manager@acme.test', 'super-admin@acme.test', 'admin@acme.test')`,
        ),
    );
    const byRole = (role: string) => staff.find((s) => s.role === role)!.id;
    const [otherManager] = await withTenant(owner.db, acmeId, (tx) =>
      tx
        .insert(users)
        .values({
          agencyId: acmeId,
          kind: "staff",
          role: "account_manager",
          name: "Hana Manager",
          email: `hana-${++counter}@accounts.test`,
          passwordHash,
        })
        .returning(),
    );
    const onTeam = (accountId: string, userIds: string[]) =>
      withTenant(owner.db, acmeId, (tx) =>
        tx
          .insert(clientStaff)
          .values(
            userIds.map((userId) => ({ agencyId: acmeId, clientAccountId: accountId, userId })),
          ),
      );
    const teamOf = async (accountId: string) =>
      (
        await withTenant(owner.db, acmeId, (tx) =>
          tx.select().from(clientStaff).where(eq(clientStaff.clientAccountId, accountId)),
        )
      )
        .map((r) => r.userId)
        .sort();
    const merge = (target: string, from: string) =>
      call(director, "POST", `/api/clients/${target}/merge`, { from, confirm: "MERGE" });

    const kept = await account("Keeps Its Manager");
    const folded = await account("Keeps Its Manager");
    await onTeam(kept.id, [byRole("account_manager")]);
    await onTeam(folded.id, [otherManager!.id, byRole("admin")]);
    expect((await merge(kept.id, folded.id)).statusCode).toBe(204);
    expect(await teamOf(kept.id)).toEqual([byRole("account_manager"), byRole("admin")].sort());

    const bare = await account("Has No Manager");
    const managed = await account("Has No Manager");
    await onTeam(bare.id, [byRole("super_admin")]);
    await onTeam(managed.id, [otherManager!.id]);
    expect((await merge(bare.id, managed.id)).statusCode).toBe(204);
    expect(await teamOf(bare.id)).toEqual([otherManager!.id, byRole("super_admin")].sort());
  });

  it("refuses when the merged team would be too big", async () => {
    const target = await account("Full Target", { teammates: 2 });
    const source = await account("Full Source", { teammates: 1, invited: 1 });
    const preview = await call(
      director,
      "GET",
      `/api/clients/${target.id}/merge-preview?from=${source.id}`,
    );
    expect(preview.json().fits).toBe(false);
    const res = await call(director, "POST", `/api/clients/${target.id}/merge`, {
      from: source.id,
      confirm: "MERGE",
    });
    expect(res.statusCode).toBe(409);
    expect((await profile(source.id)).name).toBe("Full Source");
  });

  it("won't merge an account into itself, or one that isn't there", async () => {
    const target = await account("Lonely Co");
    const self = await call(director, "POST", `/api/clients/${target.id}/merge`, {
      from: target.id,
      confirm: "MERGE",
    });
    expect(self.statusCode).toBe(400);
    const preview = await call(
      director,
      "GET",
      `/api/clients/${target.id}/merge-preview?from=nope`,
    );
    expect(preview.statusCode).toBe(404);
  });
});
