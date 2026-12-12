import { sql } from "drizzle-orm";
import type { Db } from "../client";
import { agencies } from "../schema";

/**
 * Empties a demo site's own database so it can be seeded afresh. Refuses when
 * any other agency is there: a real portal's data is never in reach. Run as
 * cps_owner; the files the old data pointed at stay in the bucket.
 */
export async function resetDemoSite(db: Db, subdomain: string): Promise<void> {
  const present = await db.select({ subdomain: agencies.subdomain }).from(agencies);
  const others = present.filter((agency) => agency.subdomain !== subdomain);
  if (others.length) {
    throw new Error(
      `This database holds other agencies (${others.map((a) => a.subdomain).join(", ")}); only a demo site's own database can be reset.`,
    );
  }
  await db.execute(sql`TRUNCATE ${agencies} CASCADE`);
}
