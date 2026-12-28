import { eq } from "drizzle-orm";
import { beforeAll, describe, expect, it } from "vitest";
import { withTenant } from "../src/client";
import { sortTables } from "../src/demo-copies/delete-order";
import {
  forgetDeletedLink,
  linksToClear,
  makeDemoCopy,
  markLinkFailed,
  markLinkReady,
  nextLinkToMake,
  NotADemoCopyError,
  onlyOneKeeper,
  removeDemoCopy,
  syncDemoCopies,
} from "../src/demo-copies";
import { agencies, agencyNames, demoCopies, demoLinks, users } from "../src/schema";
import { sampleSets } from "../src/seed/showcase";
import { people } from "../src/seed/showcase/shared/people";
import { agencyRows } from "../src/testing";
import { postgresError } from "./support/postgres-error";
import { seededDatabase } from "./support/seeded-database";

const db = seededDatabase();
const DAY = 86_400_000;
const PASSWORD = "thrown-away-password";
const daysFromNow = (days: number) => new Date(Date.now() + days * DAY);

type LinkValues = Partial<typeof demoLinks.$inferInsert>;

/** A link of the main demo, which acme plays here. */
async function addLink(suffix: string, values: LinkValues = {}) {
  await withTenant(db.owner.db, db.acme, (tx) =>
    tx.insert(demoLinks).values({
      agencyId: db.acme,
      codeHash: `hash of ${suffix}`,
      visitorName: "Lina Haddad",
      company: "Haddad Studio",
      businessType: "marketing_agency",
      days: 7,
      copySubdomain: `demo-${suffix}`,
      endsAt: daysFromNow(14),
      ...values,
    }),
  );
}

const linkOf = (suffix: string) =>
  withTenant(db.owner.db, db.acme, async (tx) => {
    const [link] = await tx
      .select()
      .from(demoLinks)
      .where(eq(demoLinks.copySubdomain, `demo-${suffix}`));
    return link;
  });

const makeNext = async () => {
  const link = await nextLinkToMake(db.owner.db, db.acme);
  return makeDemoCopy(db.owner.db, link!, sampleSets.marketing_agency, PASSWORD);
};

describe("a visitor's copy", () => {
  let first: string;
  let second: string;
  let mainBefore: Record<string, string>;

  beforeAll(async () => {
    await addLink("first000", { createdAt: daysFromNow(-2) });
    await addLink("second00", { createdAt: daysFromNow(-1) });
    mainBefore = await agencyRows(db.owner.db, db.beta);
    first = await makeNext();
    await markLinkReady(db.owner.db, (await linkOf("first000"))!);
    second = await makeNext();
    await markLinkReady(db.owner.db, (await linkOf("second00"))!);
  });

  it("is an agency of its own, under the visitor's company name, marked as a copy", async () => {
    const [agency] = await db.owner.db.select().from(agencies).where(eq(agencies.id, first));
    expect(agency).toMatchObject({ subdomain: "demo-first000", name: "Haddad Studio" });
    expect(await linkOf("first000")).toMatchObject({ copyAgencyId: first });
    const rows = await agencyRows(db.owner.db, first);
    expect(Object.keys(rows)).toEqual(expect.arrayContaining(["demo_copies", "projects", "users"]));
  });

  it("has the visitor as its Director, and sample people in the other roles", async () => {
    const staff = await withTenant(db.app.db, first, (tx) =>
      tx.select().from(users).where(eq(users.kind, "staff")),
    );
    const nameOf = (email: string) => staff.find((person) => person.email === email)?.name;
    expect(nameOf("director@demo.test")).toBe("Lina Haddad");
    expect(nameOf("admin@demo.test")).toBe(people.admin.ar);
  });

  it("goes with every row, leaving the other copy and agencies as they were", async () => {
    const secondBefore = await agencyRows(db.owner.db, second);
    await removeDemoCopy(db.owner.db, first);

    expect(await agencyRows(db.owner.db, first)).toEqual({});
    const left = await db.owner.db.select().from(agencies).where(eq(agencies.id, first));
    const names = await db.owner.db
      .select()
      .from(agencyNames)
      .where(eq(agencyNames.agencyId, first));
    expect([...left, ...names]).toEqual([]);
    expect(await agencyRows(db.owner.db, second)).toEqual(secondBefore);
    expect(await agencyRows(db.owner.db, db.beta)).toEqual(mainBefore);
    expect(await linkOf("first000")).toMatchObject({ copyAgencyId: null });
  });

  it("is the only kind of agency that can be removed", async () => {
    const before = await agencyRows(db.owner.db, db.beta);
    await expect(removeDemoCopy(db.owner.db, db.beta)).rejects.toThrow(NotADemoCopyError);
    expect(await agencyRows(db.owner.db, db.beta)).toEqual(before);
  });

  it("can't be removed by the API's role", async () => {
    expect(await postgresError(removeDemoCopy(db.app.db, second))).toMatch(/permission denied/);
  });

  it("tells its link when it was last used, and takes its end from it", async () => {
    const lastUsedAt = daysFromNow(-0.5);
    await withTenant(db.app.db, second, (tx) => tx.update(demoCopies).set({ lastUsedAt }));
    const stoppedAt = daysFromNow(-0.1);
    await withTenant(db.app.db, db.acme, (tx) =>
      tx.update(demoLinks).set({ stoppedAt }).where(eq(demoLinks.copyAgencyId, second)),
    );

    await syncDemoCopies(db.owner.db, db.acme);

    expect(await linkOf("second00")).toMatchObject({ lastUsedAt });
    const [copy] = await withTenant(db.app.db, second, (tx) => tx.select().from(demoCopies));
    expect(copy).toMatchObject({ endsAt: stoppedAt });
  });
});

describe("what the keeper finds to do", () => {
  const cleared = async () =>
    (await linksToClear(db.owner.db, db.acme, 7)).map((link) => link.copySubdomain);

  it("makes no copy for a link that is ready, failed, stopped or deleted", async () => {
    await addLink("ready000", { readyAt: new Date() });
    await addLink("stopped0", { stoppedAt: new Date() });
    await addLink("deleted0", { deleteRequestedAt: new Date() });
    await addLink("failing0");
    const failing = await nextLinkToMake(db.owner.db, db.acme);
    expect(failing).toMatchObject({ copySubdomain: "demo-failing0" });
    await markLinkFailed(db.owner.db, failing!);
    expect(await nextLinkToMake(db.owner.db, db.acme)).toBeNull();
  });

  it("clears a copy a week after its end, not before", async () => {
    await addLink("lately00", {
      copyAgencyId: db.beta,
      readyAt: new Date(),
      endsAt: daysFromNow(-6),
    });
    expect(await cleared()).toEqual(["demo-deleted0"]);
    await withTenant(db.owner.db, db.acme, (tx) =>
      tx
        .update(demoLinks)
        .set({ endsAt: daysFromNow(3), stoppedAt: daysFromNow(-8) })
        .where(eq(demoLinks.copySubdomain, "demo-lately00")),
    );
    expect(await cleared()).toEqual(["demo-deleted0", "demo-lately00"]);
  });

  it("forgets a visitor only once their link is deleted and their copy gone", async () => {
    for (const suffix of ["deleted0", "lately00"])
      await forgetDeletedLink(db.owner.db, (await linkOf(suffix))!);
    expect(await linkOf("deleted0")).toBeUndefined();
    expect(await linkOf("lately00")).toBeDefined();
  });
});

it("lets only one keeper work at a time", async () => {
  const worked: string[] = [];
  await onlyOneKeeper(db.owner.db, async () => {
    worked.push("first");
    await onlyOneKeeper(db.owner.db, async () => void worked.push("second"));
  });
  expect(worked).toEqual(["first"]);
});

describe("the order tables are emptied in", () => {
  const refer = (child: string, parent: string, yields = false) => ({ child, parent, yields });

  it("puts each table before the ones it refers to", () => {
    const order = sortTables(
      ["users", "posts", "tags"],
      [refer("posts", "users"), refer("tags", "posts")],
    );
    expect(order).toEqual(["tags", "posts", "users"]);
  });

  it("breaks a circle where the database lets go by itself", () => {
    const circle = [refer("clients", "users"), refer("users", "clients", true)];
    expect(sortTables(["users", "clients"], circle)).toEqual(["clients", "users"]);
  });

  it("gives up on a circle nothing can break", () => {
    const circle = [refer("a", "b"), refer("b", "a")];
    expect(() => sortTables(["a", "b"], circle)).toThrow(/a, b/);
  });
});
