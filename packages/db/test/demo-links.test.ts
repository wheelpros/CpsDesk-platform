import { eq, sql } from "drizzle-orm";
import { beforeAll, describe, expect, it } from "vitest";
import { withTenant } from "../src/client";
import { agencies, demoCopies, demoLinks } from "../src/schema";
import { postgresError } from "./support/postgres-error";
import { seededDatabase } from "./support/seeded-database";

const db = seededDatabase();
const NEXT_WEEK = new Date(Date.now() + 7 * 86_400_000);

const linkFor = (agencyId: string, copySubdomain = "demo-x7k2m9qa") => ({
  agencyId,
  codeHash: `hash of ${copySubdomain}`,
  visitorName: "Lina Haddad",
  company: "Haddad Studio",
  email: "lina@haddad.example",
  businessType: "marketing_agency" as const,
  days: 7,
  copySubdomain,
  endsAt: NEXT_WEEK,
});

describe("demo links and copies, as the API's role", () => {
  beforeAll(async () => {
    await withTenant(db.app.db, db.acme, (tx) => tx.insert(demoLinks).values(linkFor(db.acme)));
    await withTenant(db.owner.db, db.beta, (tx) =>
      tx.insert(demoCopies).values({ agencyId: db.beta, endsAt: NEXT_WEEK }),
    );
  });

  it("shows an agency its own links and copy, and nothing of another's", async () => {
    const seen = (agencyId: string) =>
      withTenant(db.app.db, agencyId, async (tx) => ({
        links: await tx.$count(demoLinks),
        copies: await tx.$count(demoCopies),
      }));
    expect(await seen(db.acme)).toEqual({ links: 1, copies: 0 });
    expect(await seen(db.beta)).toEqual({ links: 0, copies: 1 });
  });

  it("can't mark an agency as a copy, or stop it being one", async () => {
    const mark = withTenant(db.app.db, db.acme, (tx) =>
      tx.insert(demoCopies).values({ agencyId: db.acme, endsAt: NEXT_WEEK }),
    );
    expect(await postgresError(mark)).toMatch(/permission denied/);
    const free = withTenant(db.app.db, db.beta, (tx) => tx.delete(demoCopies));
    expect(await postgresError(free)).toMatch(/permission denied/);
  });

  it("can't move a link to another copy, or remove one", async () => {
    const point = withTenant(db.app.db, db.acme, (tx) =>
      tx.update(demoLinks).set({ copyAgencyId: db.beta }),
    );
    expect(await postgresError(point)).toMatch(/permission denied/);
    const remove = withTenant(db.app.db, db.acme, (tx) => tx.delete(demoLinks));
    expect(await postgresError(remove)).toMatch(/permission denied/);
  });

  it("only accepts an address a copy can have", async () => {
    const add = withTenant(db.app.db, db.acme, (tx) =>
      tx.insert(demoLinks).values(linkFor(db.acme, "demo-files")),
    );
    expect(await postgresError(add)).toMatch(/copy_subdomain_format/);
  });

  it("keeps the link when its copy's agency goes", async () => {
    const subdomain = "demo-gone0000";
    const [copy] = await db.owner.db
      .insert(agencies)
      .values({ subdomain, name: "Gone" })
      .returning({ id: agencies.id });
    await withTenant(db.owner.db, db.acme, (tx) =>
      tx.insert(demoLinks).values({ ...linkFor(db.acme, subdomain), copyAgencyId: copy!.id }),
    );

    await db.owner.db.execute(sql`delete from platform.agency_names where agency_id = ${copy!.id}`);
    await db.owner.db.delete(agencies).where(eq(agencies.id, copy!.id));

    const [left] = await withTenant(db.app.db, db.acme, (tx) =>
      tx.select().from(demoLinks).where(eq(demoLinks.copySubdomain, subdomain)),
    );
    expect(left).toMatchObject({ copyAgencyId: null });
  });
});
