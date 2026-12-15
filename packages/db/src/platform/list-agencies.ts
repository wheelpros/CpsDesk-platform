import { asc } from "drizzle-orm";
import type { Db } from "../client";
import { agencies } from "../schema";

/** Every agency, whatever its status. Run as cps_owner. */
export const listAgencies = (db: Db) =>
  db
    .select({ subdomain: agencies.subdomain, status: agencies.status, name: agencies.name })
    .from(agencies)
    .orderBy(asc(agencies.subdomain));
