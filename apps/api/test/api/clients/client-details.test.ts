import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { auditEvents, clientAccounts, createDb, eq, users, withTenant, type Db } from "@cpsdesk/db";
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

async function idOf(name: string): Promise<string> {
  const rows = await withTenant(owner.db, acmeId, (tx) => tx.select().from(clientAccounts));
  return rows.find((r) => r.name === name)!.id;
}

const details = {
  company: "Northwind Trading Co",
  legalName: "  Northwind Holdings Ltd  ",
  phone: "+44 20 7946 1111",
  whatsapp: "+44 7700 900111",
  website: "northwind.example/new",
  description: "Now with a café.",
};

describe("editing a client's details", () => {
  it("lets someone with clients.edit change them, and audits it", async () => {
    const id = await idOf("Northwind Trading");
    const res = await call(manager, "PATCH", `/api/clients/${id}`, details);
    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({
      name: "Northwind Trading Co",
      legalName: "Northwind Holdings Ltd",
      website: "https://northwind.example/new",
      description: "Now with a café.",
      phone: "+44 20 7946 1111",
      whatsapp: "+44 7700 900111",
    });
    const audit = await withTenant(owner.db, acmeId, (tx) =>
      tx.select().from(auditEvents).where(eq(auditEvents.action, "client.details_updated")),
    );
    expect(audit[0]).toMatchObject({ before: { company: "Northwind Trading" } });
    const client = await signInAs(testApp.app, "client");
    const company = await call(client, "GET", "/api/me/company");
    expect(company.json()).toMatchObject({
      legalName: "Northwind Holdings Ltd",
      phone: details.phone,
      whatsapp: details.whatsapp,
    });
    const undo = { ...details, company: "Northwind Trading" };
    expect((await call(manager, "PATCH", `/api/clients/${id}`, undo)).statusCode).toBe(200);
  });

  it("clears a field sent empty", async () => {
    const id = await idOf("Blue Dune Cafe");
    const res = await call(director, "PATCH", `/api/clients/${id}`, {
      ...details,
      company: "Blue Dune Cafe",
      legalName: "  ",
      website: "",
      description: "  ",
    });
    expect(res.json()).toMatchObject({ legalName: null, website: null, description: null });
  });

  it.each([
    ["a WhatsApp number without its country code", { whatsapp: "07700 900111" }],
    ["a website that isn't a web link", { website: "javascript:alert(1)" }],
    ["a legal name longer than 150 characters", { legalName: "x".repeat(151) }],
    ["an empty company name", { company: " " }],
  ])("refuses %s", async (_, change) => {
    const id = await idOf("Blue Dune Cafe");
    const res = await call(director, "PATCH", `/api/clients/${id}`, { ...details, ...change });
    expect(res.statusCode).toBe(400);
  });

  it("is refused without clients.edit, and 404 off the viewer's teams", async () => {
    const superAdmin = await signInAs(testApp.app, "super_admin");
    const northwind = await idOf("Northwind Trading");
    const refused = await call(superAdmin, "PATCH", `/api/clients/${northwind}`, details);
    expect(refused.statusCode).toBe(403);
    const blueDune = await idOf("Blue Dune Cafe");
    const hidden = await call(manager, "PATCH", `/api/clients/${blueDune}`, details);
    expect(hidden.statusCode).toBe(404);
  });
});

describe("private notes", () => {
  it("are kept per author, and nobody else reads them", async () => {
    const id = await idOf("Northwind Trading");
    const save = (cookie: string, body: string) =>
      call(cookie, "PUT", `/api/clients/${id}/note`, { body });
    expect((await save(manager, "Prefers calls on Tuesdays.")).statusCode).toBe(204);
    await save(director, "Renewal due in March.");

    const noteOf = async (cookie: string) =>
      (await call(cookie, "GET", `/api/clients/${id}`)).json().note;
    expect(await noteOf(manager)).toBe("Prefers calls on Tuesdays.");
    expect(await noteOf(director)).toBe("Renewal due in March.");
    expect(await noteOf(await signInAs(testApp.app, "super_admin"))).toBeNull();
  });

  it("go when saved empty, and stop at 5,000 characters", async () => {
    const id = await idOf("Northwind Trading");
    await call(manager, "PUT", `/api/clients/${id}/note`, { body: "" });
    expect((await call(manager, "GET", `/api/clients/${id}`)).json().note).toBeNull();
    const long = await call(manager, "PUT", `/api/clients/${id}/note`, { body: "x".repeat(5001) });
    expect(long.statusCode).toBe(400);
  });

  it("never reach the audit trail", async () => {
    const id = await idOf("Northwind Trading");
    await call(manager, "PUT", `/api/clients/${id}/note`, { body: "Secret detail" });
    const events = await withTenant(owner.db, acmeId, (tx) =>
      tx.select().from(auditEvents).where(eq(auditEvents.action, "client.note_saved")),
    );
    expect(events.length).toBeGreaterThan(0);
    expect(JSON.stringify(events)).not.toContain("Secret detail");
  });
});

describe("deleting a client", () => {
  async function doomedClient() {
    return withTenant(owner.db, acmeId, async (tx) => {
      const [account] = await tx
        .insert(clientAccounts)
        .values({ agencyId: acmeId, name: "Doomed Ltd" })
        .returning();
      const [person] = await tx
        .insert(users)
        .values({
          agencyId: acmeId,
          kind: "client",
          clientAccountId: account!.id,
          email: `doomed-${account!.id}@doomed.test`,
          name: "Doomed Owner",
        })
        .returning();
      await tx
        .update(clientAccounts)
        .set({ ownerUserId: person!.id })
        .where(eq(clientAccounts.id, account!.id));
      return { id: account!.id, email: person!.email, personId: person!.id };
    });
  }

  it("erases the account and its people, typed out and naming the owner shown", async () => {
    const doomed = await doomedClient();
    const res = await call(director, "DELETE", `/api/clients/${doomed.id}`, {
      confirm: "DELETE",
      ownerEmail: doomed.email,
    });
    expect(res.statusCode).toBe(204);
    expect((await call(director, "GET", `/api/clients/${doomed.id}`)).statusCode).toBe(404);
    const left = await withTenant(owner.db, acmeId, (tx) =>
      tx.select().from(users).where(eq(users.id, doomed.personId)),
    );
    expect(left).toEqual([]);
    const audit = await withTenant(owner.db, acmeId, (tx) =>
      tx.select().from(auditEvents).where(eq(auditEvents.targetId, doomed.id)),
    );
    expect(audit.map((a) => a.action)).toContain("client.deleted");
  });

  it("refuses when the page showed a different owner, or the word isn't typed", async () => {
    const doomed = await doomedClient();
    const stale = await call(director, "DELETE", `/api/clients/${doomed.id}`, {
      confirm: "DELETE",
      ownerEmail: "someone-else@doomed.test",
    });
    expect(stale.statusCode).toBe(409);
    const untyped = await call(director, "DELETE", `/api/clients/${doomed.id}`, {
      confirm: "delete",
      ownerEmail: doomed.email,
    });
    expect(untyped.statusCode).toBe(400);
  });

  it("is for clients.delete only", async () => {
    const doomed = await doomedClient();
    const res = await call(manager, "DELETE", `/api/clients/${doomed.id}`, {
      confirm: "DELETE",
      ownerEmail: doomed.email,
    });
    expect(res.statusCode).toBe(403);
  });
});
