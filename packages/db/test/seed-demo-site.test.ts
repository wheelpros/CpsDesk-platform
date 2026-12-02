import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { createDb, withTenant, type Db } from "../src/client";
import { agencies, clientAccounts, users } from "../src/schema";
import { seedDemoSite } from "../src/seed/seed-demo-site";
import { startTestDatabase, type TestDatabase } from "../src/testing";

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

const site = { subdomain: "demo", name: "CpsDesk", password: "a-demo-site-password" };

describe("seedDemoSite", () => {
  it("creates one agency with Beta's sample data under the site's name", async () => {
    await seedDemoSite(owner.db, site);

    const all = await owner.db.select().from(agencies);
    expect(all).toHaveLength(1);
    expect(all[0]).toMatchObject({ subdomain: "demo", name: "CpsDesk", nameAr: "CpsDesk" });

    const agencyId = all[0]!.id;
    const people = await withTenant(owner.db, agencyId, (tx) => tx.select().from(users));
    expect(people.map((p) => p.email)).toContain("director@beta.test");
    expect(people.every((p) => p.agencyId === agencyId)).toBe(true);
    const clients = await withTenant(owner.db, agencyId, (tx) => tx.select().from(clientAccounts));
    expect(clients.length).toBeGreaterThan(0);
  });

  it("refuses to run twice", async () => {
    await expect(seedDemoSite(owner.db, site)).rejects.toThrow(/already exists/);
    const betas = await owner.db.select().from(agencies).where(eq(agencies.subdomain, "beta"));
    expect(betas).toEqual([]);
  });
});
