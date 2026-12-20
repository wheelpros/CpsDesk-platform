import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { clientAccounts, createDb, users, withTenant, type Db } from "@cpsdesk/db";
import { agencyIdOf, caller, signInAs } from "../support/people";
import { signIn, startTestApp, type TestApp } from "../support/test-app";

let testApp: TestApp;
let owner: { db: Db; pool: { end: () => Promise<void> } };
let acmeId: string;
let call: ReturnType<typeof caller>;
let director: string;
let manager: string;

beforeAll(async () => {
  testApp = await startTestApp();
  owner = createDb(testApp.database.ownerUrl, 1);
  acmeId = await agencyIdOf(testApp.app, "acme");
  call = caller(testApp.app);
  director = await signIn(testApp.app, "acme");
  manager = await signInAs(testApp.app, "account_manager");
}, 120_000);

afterAll(async () => {
  await owner?.pool.end();
  await testApp?.close();
});

const list = async (cookie: string, query = "") =>
  (await call(cookie, "GET", `/api/clients${query}`)).json();

async function idOf(name: string): Promise<string> {
  const rows = await withTenant(owner.db, acmeId, (tx) => tx.select().from(clientAccounts));
  return rows.find((r) => r.name === name)!.id;
}

describe("the clients list", () => {
  it("shows the Director every client with its owner, ten to a page", async () => {
    const page = await list(director);
    expect(page).toMatchObject({ page: 1, pageSize: 10, total: 2 });
    expect(page.items).toEqual([
      expect.objectContaining({ name: "Blue Dune Cafe", ownerEmail: "blue-dune@acme.test" }),
      expect.objectContaining({
        name: "Northwind Trading",
        ownerName: "Northwind Owner",
        ownerEmail: "client@acme.test",
      }),
    ]);
  });

  it("shows other staff only the clients whose team they are on", async () => {
    const managed = await list(manager);
    expect(managed.items.map((c: { name: string }) => c.name)).toEqual(["Northwind Trading"]);
    expect(managed.total).toBe(1);
    const superAdmin = await signInAs(testApp.app, "super_admin");
    expect((await list(superAdmin)).total).toBe(1);
  });

  it("finds a client by company, by anyone's name or by anyone's email", async () => {
    for (const search of ["northwind", "Nora Teammate", "teammate@acme"]) {
      const found = await list(director, `?search=${encodeURIComponent(search)}`);
      expect(found.items.map((c: { name: string }) => c.name)).toEqual(["Northwind Trading"]);
    }
    expect((await list(director, "?search=nobody-like-this")).items).toEqual([]);
  });

  it("pages past the first ten", async () => {
    await withTenant(owner.db, acmeId, (tx) =>
      tx
        .insert(clientAccounts)
        .values(
          Array.from({ length: 11 }, (_, i) => ({ agencyId: acmeId, name: `Zed Paged ${i}` })),
        ),
    );
    const first = await list(director);
    const second = await list(director, "?page=2");
    expect(first.items).toHaveLength(10);
    expect(second).toMatchObject({ page: 2, total: 13 });
    expect(second.items).toHaveLength(3);
    const ids = new Set([...first.items, ...second.items].map((c: { id: string }) => c.id));
    expect(ids.size).toBe(13);
  });

  it("is closed to staff without clients.details and to clients", async () => {
    const admin = await signInAs(testApp.app, "admin");
    const client = await signInAs(testApp.app, "client");
    expect((await call(admin, "GET", "/api/clients")).statusCode).toBe(403);
    expect((await call(client, "GET", "/api/clients")).statusCode).toBe(403);
  });
});

describe("a client's profile", () => {
  it("has the company details and its people, owner first", async () => {
    const res = await call(director, "GET", `/api/clients/${await idOf("Northwind Trading")}`);
    expect(res.statusCode).toBe(200);
    const profile = res.json();
    expect(profile).toMatchObject({
      name: "Northwind Trading",
      website: "https://northwind.example",
      owner: { email: "client@acme.test" },
      phone: "+44 20 7946 0000",
      whatsapp: "+44 7700 900000",
    });
    expect(profile.owner).not.toHaveProperty("phone");
    expect(profile.owner).not.toHaveProperty("whatsapp");
    expect(profile.people).toEqual([
      expect.objectContaining({ email: "client@acme.test", isOwner: true, status: "active" }),
      expect.objectContaining({ email: "teammate@acme.test", isOwner: false, status: "active" }),
    ]);
  });

  it("marks someone who hasn't accepted their invitation", async () => {
    const accountId = await idOf("Blue Dune Cafe");
    await withTenant(owner.db, acmeId, (tx) =>
      tx.insert(users).values({
        agencyId: acmeId,
        kind: "client",
        clientAccountId: accountId,
        email: "never-accepted@blue-dune.test",
        name: "Never Accepted",
      }),
    );
    const profile = (await call(director, "GET", `/api/clients/${accountId}`)).json();
    expect(profile.people).toContainEqual(
      expect.objectContaining({ email: "never-accepted@blue-dune.test", status: "expired" }),
    );
  });

  it("is the same 404 for a client the viewer isn't on the team of", async () => {
    const res = await call(manager, "GET", `/api/clients/${await idOf("Blue Dune Cafe")}`);
    expect(res.statusCode).toBe(404);
    expect(res.json()).toEqual({ error: { code: "not_found", message: "Not found" } });
  });
});
