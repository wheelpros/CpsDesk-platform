import { ne } from "drizzle-orm";
import type { Db } from "../client";
import { agencies } from "../schema";

/** Whether this database holds any agency but this one, whatever its status. Run as cps_owner. */
export async function hasOtherAgencies(db: Db, subdomain: string): Promise<boolean> {
  const others = await db
    .select({ id: agencies.id })
    .from(agencies)
    .where(ne(agencies.subdomain, subdomain))
    .limit(1);
  return others.length > 0;
}
