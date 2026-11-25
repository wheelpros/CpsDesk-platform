import { eq } from "drizzle-orm";
import { agencies } from "../schema";
import type { Db } from "../client";

export async function agencyIdOf(db: Db, subdomain: string): Promise<string> {
  const [agency] = await db
    .select({ id: agencies.id })
    .from(agencies)
    .where(eq(agencies.subdomain, subdomain));
  return agency!.id;
}
