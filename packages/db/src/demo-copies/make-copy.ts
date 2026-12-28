import { eq } from "drizzle-orm";
import type { Db, TenantTx } from "../client";
import { enterAgency } from "../platform/platform-actor";
import { agencies, demoCopies, demoLinks } from "../schema";
import { fillDemo } from "../seed/fill/fill-demo";
import type { SampleSet } from "../seed/showcase/sample-set";
import type { DemoLinkWork } from "./waiting-links";

/**
 * Makes a link's copy and fills in what the database seed writes. The agency,
 * its mark as a copy and its place on the link commit together, so whatever
 * happens next, an agency made here can be recognised and removed.
 */
export async function makeDemoCopy(
  db: Db,
  link: DemoLinkWork,
  sample: SampleSet,
  password: string,
): Promise<string> {
  const copyId = await db.transaction(async (tx) => {
    const id = await insertCopy(tx, link, sample);
    await enterAgency(tx, link.agencyId);
    await tx.update(demoLinks).set({ copyAgencyId: id }).where(eq(demoLinks.id, link.id));
    return id;
  });
  await fillDemo(db, copyId, ledBy(link.visitorName, sample), password);
  return copyId;
}

/** Visitors are the Director of their own demo, under their own name. Everyone else in it is made up. */
function ledBy(visitorName: string, sample: SampleSet): SampleSet {
  const people = sample.cast.people.map((person) =>
    person.role === "director" ? { ...person, name: visitorName } : person,
  );
  return { ...sample, cast: { ...sample.cast, people } };
}

async function insertCopy(tx: TenantTx, link: DemoLinkWork, { cast }: SampleSet) {
  const [copy] = await tx
    .insert(agencies)
    .values({
      subdomain: link.copySubdomain,
      name: link.company,
      nameAr: link.company,
      defaultLocale: cast.defaultLocale,
      timeZone: cast.timeZone,
    })
    .returning({ id: agencies.id });
  await enterAgency(tx, copy!.id);
  await tx.insert(demoCopies).values({ agencyId: copy!.id, endsAt: link.endsAt });
  return copy!.id;
}
