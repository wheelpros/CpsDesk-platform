import { describe, expect, it } from "vitest";
import { eq, sql } from "drizzle-orm";
import { resetDemoSite } from "../src/seed/reset-demo-site";
import { agencies, agencyNames } from "../src/schema";
import { postgresError } from "./support/postgres-error";
import { seededDatabase } from "./support/seeded-database";

const db = seededDatabase();

const rename = (id: string, subdomain: string) =>
  db.owner.db.update(agencies).set({ subdomain }).where(eq(agencies.id, id));
const namesOf = async (id: string) => {
  const rows = await db.owner.db.select().from(agencyNames).where(eq(agencyNames.agencyId, id));
  return rows.map((row) => row.subdomain).sort();
};

describe("agency names", () => {
  it("are recorded as agencies take them", async () => {
    expect(await namesOf(db.acme)).toEqual(["acme"]);
  });

  it("stay with the agency that gave them up", async () => {
    await rename(db.acme, "acme-new");
    expect(await namesOf(db.acme)).toEqual(["acme", "acme-new"]);

    expect(await postgresError(rename(db.beta, "acme"))).toMatch(/used to belong/);
    const create = db.owner.db.insert(agencies).values({ subdomain: "acme", name: "Newcomer" });
    expect(await postgresError(create)).toMatch(/used to belong/);

    await rename(db.acme, "acme");
    expect(await namesOf(db.acme)).toEqual(["acme", "acme-new"]);
  });

  it("are out of the API role's reach", async () => {
    const read = db.app.db.execute(sql`select * from platform.agency_names`);
    expect(await postgresError(read)).toMatch(/permission denied/);
  });

  it("are cleared with a demo site, so it can take its name again", async () => {
    await db.owner.db.execute(sql`truncate agencies cascade`);
    await db.owner.db.insert(agencies).values({ subdomain: "demo", name: "Demo" });
    await resetDemoSite(db.owner.db, "demo");
    await db.owner.db.insert(agencies).values({ subdomain: "demo", name: "Demo again" });
    expect(await db.owner.db.select().from(agencyNames)).toHaveLength(1);
  });
});
