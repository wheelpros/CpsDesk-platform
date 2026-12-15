import { sql } from "drizzle-orm";
import type { Actor } from "../audit-log";
import type { TenantTx } from "../client";

/** The platform itself, acting on an agency from outside it. */
export const PLATFORM: Actor = { userId: null, via: "system", ipAddress: null, requestId: null };

/** Row-level security binds the schema's owner too, so platform work names the agency it is in. */
export const enterAgency = (tx: TenantTx, agencyId: string) =>
  tx.execute(sql`select set_config('app.agency_id', ${agencyId}, true)`);
