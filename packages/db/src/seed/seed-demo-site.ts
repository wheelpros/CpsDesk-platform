import { eq } from "drizzle-orm";
import type { Db } from "../client";
import { agencies } from "../schema";
import { demoAgencies } from "./data/demo-agencies";
import { seedDemo } from "./seed";

export interface DemoSite {
  /** The first label of the site's address: "demo" for demo.cpsdesk.co.uk. */
  subdomain: string;
  name: string;
  password: string;
}

const SOURCE = "beta";

/**
 * A public demo site: Beta Studio's sample data under the site's own address
 * and name. The sample people keep their @beta.test emails. Run once, as
 * cps_owner, on a database of its own; it refuses to run twice.
 */
export async function seedDemoSite(db: Db, site: DemoSite): Promise<void> {
  const taken = await db
    .select({ id: agencies.id })
    .from(agencies)
    .where(eq(agencies.subdomain, site.subdomain));
  if (taken.length) throw new Error(`The agency "${site.subdomain}" already exists.`);

  const source = demoAgencies.filter((agency) => agency.subdomain === SOURCE);
  await seedDemo(db, site.password, source);
  await db
    .update(agencies)
    .set({ subdomain: site.subdomain, name: site.name, nameAr: site.name })
    .where(eq(agencies.subdomain, SOURCE));
}
