import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  clientAccounts,
  createDb,
  DEMO_PASSWORD,
  demoEmail,
  rolePermissions,
  sql,
  userPermissionOverrides,
  users,
  withTenant,
  type Db,
} from "@cpsdesk/db";
import { hostOf, originOf, signIn, startTestApp, type TestApp } from "../support/test-app";

type Person = Parameters<typeof demoEmail>[0];

let testApp: TestApp;
let owner: { db: Db; pool: { end: () => Promise<void> } };
const agencyIds: Record<string, string> = {};

beforeAll(async () => {
  testApp = await startTestApp();
  owner = createDb(testApp.database.ownerUrl, 1);
  for (const subdomain of ["acme", "beta"]) {
    const res = await testApp.app.inject({
      url: "/api/agency",
      headers: { host: hostOf(subdomain) },
    });
    agencyIds[subdomain] = res.json().id;
  }
}, 120_000);

afterAll(async () => {
  await owner?.pool.end();
  await testApp?.close();
});

const signInAs = (person: Person, subdomain = "acme") =>
  signIn(testApp.app, subdomain, DEMO_PASSWORD, demoEmail(person, subdomain));

function call(cookie: string, method: "GET" | "POST" | "PUT", url: string, payload?: object) {
  return testApp.app.inject({
    method,
    url,
    payload,
    headers: { host: hostOf("acme"), origin: originOf("acme"), cookie },
  });
}

const listClients = (cookie: string) => call(cookie, "GET", "/api/clients");
/** A clients.edit action: writing your own note on Northwind, whose team everyone here is on. */
async function editClient(cookie: string) {
  const [northwind] = await withTenant(owner.db, agencyIds.acme!, (tx) =>
    tx
      .select()
      .from(clientAccounts)
      .where(sql`${clientAccounts.name} = 'Northwind Trading'`),
  );
  return call(cookie, "PUT", `/api/clients/${northwind!.id}/note`, { body: "Checked" });
}

async function userId(email: string): Promise<string> {
  const [row] = await withTenant(owner.db, agencyIds.acme!, (tx) =>
    tx
      .select()
      .from(users)
      .where(sql`${users.email} = ${email}`),
  );
  return row!.id;
}

describe("catalog defaults, as in the original portal", () => {
  it("let the Director do everything", async () => {
    const cookie = await signInAs("director");
    expect((await listClients(cookie)).statusCode).toBe(200);
    expect((await editClient(cookie)).statusCode).toBe(204);
  });

  it("let an Account Manager see and edit clients", async () => {
    const cookie = await signInAs("account_manager");
    expect((await listClients(cookie)).statusCode).toBe(200);
    expect((await editClient(cookie)).statusCode).toBe(204);
  });

  it("let a Super Admin see clients but not edit them", async () => {
    const cookie = await signInAs("super_admin");
    expect((await listClients(cookie)).statusCode).toBe(200);
    expect((await editClient(cookie)).statusCode).toBe(403);
  });

  it("keep an Admin out of Clients Management", async () => {
    const cookie = await signInAs("admin");
    const res = await listClients(cookie);
    expect(res.statusCode).toBe(403);
    expect(res.json().error.code).toBe("forbidden");
  });

  it("give a client person no staff permission at all", async () => {
    const cookie = await signInAs("client");
    expect((await listClients(cookie)).statusCode).toBe(403);
    const me = await call(cookie, "GET", "/api/auth/me");
    expect(me.json()).toMatchObject({
      kind: "client",
      role: null,
      permissions: [],
      ownsCompany: true,
    });
  });
});

describe("the Director's changes", () => {
  it("apply on the very next request, without signing in again", async () => {
    const cookie = await signInAs("admin");
    expect((await listClients(cookie)).statusCode).toBe(403);

    await withTenant(owner.db, agencyIds.acme!, (tx) =>
      tx.insert(rolePermissions).values({
        agencyId: agencyIds.acme!,
        role: "admin",
        permission: "clients.details",
        allowed: true,
      }),
    );
    expect((await listClients(cookie)).statusCode).toBe(200);
    const me = await call(cookie, "GET", "/api/auth/me");
    expect(me.json().permissions).toContain("clients.details");
  });

  it("let a one-person Deny beat the role", async () => {
    const email = demoEmail("account_manager", "acme");
    const cookie = await signInAs("account_manager");
    const managerId = await userId(email);
    await withTenant(owner.db, agencyIds.acme!, (tx) =>
      tx.insert(userPermissionOverrides).values({
        agencyId: agencyIds.acme!,
        userId: managerId,
        permission: "clients.edit",
        allowed: false,
      }),
    );
    expect((await editClient(cookie)).statusCode).toBe(403);
  });

  it("stay inside their own agency", async () => {
    const betaAdmin = await signIn(testApp.app, "beta", DEMO_PASSWORD, demoEmail("admin", "beta"));
    const res = await testApp.app.inject({
      url: "/api/clients",
      headers: { host: hostOf("beta"), cookie: betaAdmin },
    });
    expect(res.statusCode).toBe(403);
  });
});
