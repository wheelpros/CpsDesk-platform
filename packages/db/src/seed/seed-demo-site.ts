import { hash } from "@node-rs/argon2";
import { eq } from "drizzle-orm";
import type { Db } from "../client";
import { agencies } from "../schema";
import { fillAgency, seedStaff } from "./fill/fill-agency";
import { sampleSets } from "./showcase";
import type { BusinessType } from "./showcase/business-types";

export interface DemoSite {
  /** The first label of the site's address: "demo" for demo.cpsdesk.com. */
  subdomain: string;
  name: string;
  password: string;
  /** Whose work it shows; a marketing agency's unless told otherwise. */
  type?: BusinessType;
}

/**
 * A public demo site: one type of company's sample work under the site's own
 * address and name. Its people keep their @demo.test emails. Run as cps_owner;
 * it refuses an address that is taken and touches no other agency.
 */
export async function seedDemoSite(db: Db, site: DemoSite): Promise<void> {
  const taken = await db
    .select({ id: agencies.id })
    .from(agencies)
    .where(eq(agencies.subdomain, site.subdomain));
  if (taken.length) throw new Error(`The agency "${site.subdomain}" already exists.`);

  const sample = sampleSets[site.type ?? "marketing_agency"];
  const [agency] = await db
    .insert(agencies)
    .values({
      subdomain: site.subdomain,
      name: site.name,
      nameAr: site.name,
      defaultLocale: sample.cast.defaultLocale,
      timeZone: sample.cast.timeZone,
    })
    .returning({ id: agencies.id });
  const passwordHash = await hash(site.password);
  await seedStaff(db, agency!.id, sample, passwordHash);
  await fillAgency(db, agency!.id, sample, passwordHash);
}
