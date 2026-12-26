import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  clientAccounts,
  createDb,
  DEMO_PASSWORD,
  sql,
  users,
  withTenant,
  type Db,
} from "@cpsdesk/db";
import { hash } from "@node-rs/argon2";
import { agencyIdOf, caller, signInAs } from "../support/people";
import { signIn, startTestApp, type TestApp } from "../support/test-app";

let testApp: TestApp;
let owner: { db: Db; pool: { end: () => Promise<void> } };
let acmeId: string;
let call: ReturnType<typeof caller>;
let director: string;
let manager: string;
let superAdmin: string;
let northwind: string;
let blueDune: string;

type Team = {
  columns: {
    role: string;
    editable: boolean;
    single: boolean;
    members: { id: string; name: string; active: boolean }[];
    candidates: { id: string; name: string }[];
  }[];
};

beforeAll(async () => {
  testApp = await startTestApp();
  owner = createDb(testApp.database.ownerUrl, 1);
  acmeId = await agencyIdOf(testApp.app, "acme");
  call = caller(testApp.app);
  director = await signIn(testApp.app, "acme");
  manager = await signInAs(testApp.app, "account_manager");
  superAdmin = await signInAs(testApp.app, "super_admin");
  const accounts = await withTenant(owner.db, acmeId, (tx) => tx.select().from(clientAccounts));
  northwind = accounts.find((a) => a.name === "Northwind Trading")!.id;
  blueDune = accounts.find((a) => a.name === "Blue Dune Cafe")!.id;
}, 120_000);

afterAll(async () => {
  await owner?.pool.end();
  await testApp?.close();
});

async function staffMember(role: "admin" | "super_admin" | "account_manager", name: string) {
  const [row] = await withTenant(owner.db, acmeId, async (tx) =>
    tx
      .insert(users)
      .values({
        agencyId: acmeId,
        kind: "staff",
        role,
        name,
        email: `${name.toLowerCase().replaceAll(" ", ".")}@acme.test`,
        passwordHash: await hash(DEMO_PASSWORD),
      })
      .returning(),
  );
  return row!;
}

const teamOf = async (cookie: string, client = northwind): Promise<Team> =>
  (await call(cookie, "GET", `/api/clients/${client}/staff`)).json();
const column = (team: Team, role: string) => team.columns.find((c) => c.role === role)!;

describe("a client's staff team", () => {
  it("comes in three columns, and the Director may change them all", async () => {
    const team = await teamOf(director);
    expect(team.columns.map((c) => c.role)).toEqual(["account_manager", "super_admin", "admin"]);
    expect(column(team, "account_manager").members.map((m) => m.name)).toEqual([
      "Sara Account Manager",
    ]);
    expect(column(team, "super_admin").members.map((m) => m.name)).toEqual(["Omar Super Admin"]);
    expect(column(team, "admin").members.map((m) => m.name)).toEqual(["Lina Admin"]);
    expect(team.columns.every((c) => c.editable)).toBe(true);
  });

  it("lets an Account Manager change the Super Admin and Admin columns only", async () => {
    const team = await teamOf(manager);
    expect(team.columns.map((c) => [c.role, c.editable])).toEqual([
      ["account_manager", false],
      ["super_admin", true],
      ["admin", true],
    ]);
    expect(column(team, "account_manager").candidates).toEqual([]);
  });

  it("offers active staff of the column's role who aren't on it yet", async () => {
    const extra = await staffMember("admin", "Ben Admin");
    const team = await teamOf(superAdmin);
    const offered = column(team, "admin").candidates.map((c) => c.id);
    expect(offered).toContain(extra.id);
    expect(offered).not.toContain(column(team, "admin").members[0]!.id);
  });

  it("shows the client to someone once they're added", async () => {
    const newcomer = await staffMember("super_admin", "Sam Super");
    const cookie = await signIn(testApp.app, "acme", DEMO_PASSWORD, newcomer.email);
    expect((await call(cookie, "GET", "/api/clients")).json().total).toBe(0);

    const res = await call(manager, "POST", `/api/clients/${northwind}/staff`, {
      userId: newcomer.id,
    });
    expect(res.statusCode).toBe(200);
    expect(column(res.json(), "super_admin").members.map((m: { id: string }) => m.id)).toContain(
      newcomer.id,
    );
    expect((await call(cookie, "GET", "/api/clients")).json().total).toBe(1);

    const removed = await call(manager, "DELETE", `/api/clients/${northwind}/staff/${newcomer.id}`);
    expect(removed.statusCode).toBe(200);
    expect((await call(cookie, "GET", `/api/clients/${northwind}`)).statusCode).toBe(404);
  });

  it("holds one account manager: adding another replaces them", async () => {
    const before = await teamOf(director);
    expect(before.columns.map((c) => [c.role, c.single])).toEqual([
      ["account_manager", true],
      ["super_admin", false],
      ["admin", false],
    ]);
    const sara = column(before, "account_manager").members[0]!;
    const karim = await staffMember("account_manager", "Karim Manager");

    const res = await call(director, "POST", `/api/clients/${northwind}/staff`, {
      userId: karim.id,
    });
    expect(res.statusCode).toBe(200);
    expect(column(res.json(), "account_manager").members.map((m: { id: string }) => m.id)).toEqual([
      karim.id,
    ]);
    expect((await call(manager, "GET", `/api/clients/${northwind}`)).statusCode).toBe(404);
    const audit = await withTenant(owner.db, acmeId, (tx) =>
      tx.execute(
        sql`select before, after from audit_events
            where action = 'client.staff_removed' and target_id = ${northwind}
            order by created_at desc limit 1`,
      ),
    );
    expect(audit.rows[0]).toEqual({ before: { userId: sara.id }, after: { replacedBy: karim.id } });

    await call(director, "POST", `/api/clients/${northwind}/staff`, { userId: sara.id });
    expect(column(await teamOf(director), "account_manager").members.map((m) => m.id)).toEqual([
      sara.id,
    ]);
  });

  it("refuses a column the viewer doesn't manage", async () => {
    const otherManager = await staffMember("account_manager", "Omar Haddad");
    const add = await call(superAdmin, "POST", `/api/clients/${northwind}/staff`, {
      userId: otherManager.id,
    });
    expect(add.statusCode).toBe(403);
    const team = await teamOf(manager);
    const self = column(team, "account_manager").members[0]!.id;
    const leave = await call(manager, "DELETE", `/api/clients/${northwind}/staff/${self}`);
    expect(leave.statusCode).toBe(403);
  });

  it("only takes active staff in a team role", async () => {
    const people = await withTenant(owner.db, acmeId, (tx) =>
      tx
        .select()
        .from(users)
        .where(sql`${users.email} in ('client@acme.test', 'director@acme.test')`),
    );
    for (const userId of [...people.map((p) => p.id), crypto.randomUUID()]) {
      const res = await call(director, "POST", `/api/clients/${northwind}/staff`, { userId });
      expect(res.statusCode).toBe(404);
    }
  });

  it("marks a member who was deactivated, and still lets them be taken off", async () => {
    const leaver = await staffMember("admin", "Dina Leaver");
    await call(director, "POST", `/api/clients/${northwind}/staff`, { userId: leaver.id });
    const memberOf = (team: Team) => column(team, "admin").members.find((m) => m.id === leaver.id);
    expect(memberOf(await teamOf(director))).toMatchObject({ active: true });

    await call(director, "PUT", `/api/settings/staff/${leaver.id}/active`, { active: false });
    expect(memberOf(await teamOf(director))).toMatchObject({ active: false });
    const removed = await call(director, "DELETE", `/api/clients/${northwind}/staff/${leaver.id}`);
    expect(removed.statusCode).toBe(200);
    expect(memberOf(removed.json())).toBeUndefined();
  });

  it("answers 404 for a member who isn't on the team, or a client off the viewer's teams", async () => {
    const stranger = crypto.randomUUID();
    expect(
      (await call(director, "DELETE", `/api/clients/${northwind}/staff/${stranger}`)).statusCode,
    ).toBe(404);
    expect((await call(manager, "GET", `/api/clients/${blueDune}/staff`)).statusCode).toBe(404);
  });
});
