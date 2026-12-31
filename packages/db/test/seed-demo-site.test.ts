import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eq, like } from "drizzle-orm";
import { createDb, withTenant, type Db } from "../src/client";
import { agencies, clientAccounts, projects, users } from "../src/schema";
import { seedDemoSite } from "../src/seed/seed-demo-site";
import { resetDemoSite } from "../src/seed/reset-demo-site";
import { seedDemo } from "../src/seed/seed";
import { agencyRows, startTestDatabase, type TestDatabase } from "../src/testing";

let database: TestDatabase;
let owner: { db: Db; pool: { end: () => Promise<void> } };

beforeAll(async () => {
  database = await startTestDatabase();
  owner = createDb(database.ownerUrl, 2);
}, 120_000);

afterAll(async () => {
  await owner?.pool.end();
  await database?.stop();
});

const site = { subdomain: "showroom", name: "CpsDesk", password: "a-demo-site-password" };

describe("seedDemoSite", () => {
  it("creates one agency with the showcase data under the site's name", async () => {
    await seedDemoSite(owner.db, site);

    const all = await owner.db.select().from(agencies);
    expect(all).toHaveLength(1);
    expect(all[0]).toMatchObject({ subdomain: "showroom", name: "CpsDesk", nameAr: "CpsDesk" });

    const agencyId = all[0]!.id;
    const people = await withTenant(owner.db, agencyId, (tx) => tx.select().from(users));
    expect(people.map((p) => p.email)).toContain("director@demo.test");
    expect(people.every((p) => p.agencyId === agencyId)).toBe(true);
    const clients = await withTenant(owner.db, agencyId, (tx) => tx.select().from(clientAccounts));
    expect(clients).toHaveLength(5);
    const projectRows = await withTenant(owner.db, agencyId, (tx) => tx.select().from(projects));
    expect(projectRows).toHaveLength(8);
  });

  it("has one member of staff in each role, the same people the role switch offers", async () => {
    const [agency] = await owner.db.select({ id: agencies.id }).from(agencies);
    const staff = await withTenant(owner.db, agency!.id, (tx) =>
      tx.select({ role: users.role }).from(users).where(eq(users.kind, "staff")),
    );
    expect(staff.map((person) => person.role).sort()).toEqual([
      "account_manager",
      "admin",
      "director",
      "super_admin",
    ]);
  });

  it("refuses to run twice", async () => {
    await expect(seedDemoSite(owner.db, site)).rejects.toThrow(/already exists/);
    const sources = await owner.db.select().from(agencies).where(eq(agencies.subdomain, "demo"));
    expect(sources).toEqual([]);
  });

  it("starts over after a reset", async () => {
    await resetDemoSite(owner.db, site.subdomain);
    expect(await owner.db.select().from(agencies)).toEqual([]);
    await seedDemoSite(owner.db, site);
    expect(await owner.db.select().from(agencies)).toHaveLength(1);
  });

  it("fills copies beside the main demo without changing it", async () => {
    const main = { ...site, subdomain: "demo" };
    await seedDemoSite(owner.db, main);
    const [mainAgency] = await owner.db
      .select({ id: agencies.id })
      .from(agencies)
      .where(eq(agencies.subdomain, main.subdomain));
    const before = await agencyRows(owner.db, mainAgency!.id);

    for (const subdomain of ["demo-first000", "demo-second00"]) {
      await seedDemoSite(owner.db, { ...site, subdomain, name: "A visitor's company" });
    }

    expect(await agencyRows(owner.db, mainAgency!.id)).toEqual(before);
    const copies = await owner.db
      .select({ id: agencies.id, name: agencies.name })
      .from(agencies)
      .where(like(agencies.subdomain, "demo-%"));
    expect(copies.map((copy) => copy.name)).toEqual(["A visitor's company", "A visitor's company"]);
    for (const copy of copies) {
      expect(Object.keys(await agencyRows(owner.db, copy.id))).toEqual(Object.keys(before));
    }
  });

  it("won't reset a database that holds another agency", async () => {
    await seedDemo(owner.db);
    await expect(resetDemoSite(owner.db, site.subdomain)).rejects.toThrow(/other agencies/);
    expect((await owner.db.select().from(agencies)).length).toBeGreaterThan(1);
  });
});
