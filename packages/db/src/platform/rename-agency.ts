import { and, eq } from "drizzle-orm";
import { recordAudit } from "../audit-log";
import type { Db } from "../client";
import { agencies, agencyNames } from "../schema";
import { takingName } from "./errors";
import { lockAgency } from "./lock-agency";
import { enterAgency, PLATFORM } from "./platform-actor";

/**
 * Gives an agency a new address. The old one stays its own for good and leads
 * to the new one. Returns the agency's id. Run as cps_owner.
 */
export async function renameAgency(db: Db, from: string, to: string): Promise<string> {
  return takingName(to, () =>
    db.transaction(async (tx) => {
      const agency = await lockAgency(tx, from);
      if (agency.status !== "active")
        throw new Error(`"${from}" is ${agency.status}; only an active agency can be renamed.`);

      await enterAgency(tx, agency.id);
      await tx.update(agencies).set({ subdomain: to }).where(eq(agencies.id, agency.id));
      await recordAudit(tx, agency.id, PLATFORM, {
        action: "agency.renamed",
        targetType: "agency",
        targetId: agency.id,
        before: { subdomain: from },
        after: { subdomain: to },
      });
      return agency.id;
    }),
  );
}

/** The agency now called `to` that was once called `from`: a rename that has already happened. */
export async function findRenamed(db: Db, from: string, to: string): Promise<string | null> {
  const [agency] = await db
    .select({ id: agencies.id })
    .from(agencyNames)
    .innerJoin(agencies, eq(agencies.id, agencyNames.agencyId))
    .where(and(eq(agencyNames.subdomain, from), eq(agencies.subdomain, to)));
  return agency?.id ?? null;
}

/** Whether the agency called `current` has had this name, and so may go back to it. */
export async function hasHadName(db: Db, current: string, name: string): Promise<boolean> {
  return (await findRenamed(db, name, current)) !== null;
}
