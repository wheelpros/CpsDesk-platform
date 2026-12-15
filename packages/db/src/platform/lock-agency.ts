import { eq } from "drizzle-orm";
import type { TenantTx } from "../client";
import { agencies } from "../schema";

/** The agency with this present name, held until the transaction ends. */
export async function lockAgency(tx: TenantTx, subdomain: string) {
  const [agency] = await tx
    .select({ id: agencies.id, subdomain: agencies.subdomain, status: agencies.status })
    .from(agencies)
    .where(eq(agencies.subdomain, subdomain))
    .for("update");
  if (!agency) throw new Error(`No agency has the subdomain "${subdomain}".`);
  return agency;
}
