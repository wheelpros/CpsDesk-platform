import { SUBDOMAIN_RULES, subdomainProblem } from "@cpsdesk/contracts";
import { findRenamed, hasHadName, renameAgency, type Db } from "@cpsdesk/db";
import { webUrlOf } from "../../config";
import { checkAddress, type AddressCheck } from "./check-address";
import type { PlatformAccess } from "./open-agency";
import { withOwnerDb } from "./owner-db";

export interface MovedAgency {
  isNew: boolean;
  signInUrl: string;
  address: AddressCheck;
}

/** Moves an agency to a new address and looks at it there. Repeating a finished move only looks again. */
export async function moveAgency(
  { from, to }: { from: string; to: string },
  { config, ownerUrl, request }: PlatformAccess,
): Promise<MovedAgency> {
  const { agencyId, isNew } = await withOwnerDb(ownerUrl, (db) => move(db, from, to));
  return {
    isNew,
    signInUrl: webUrlOf(config, to, "/sign-in"),
    address: await checkAddress(config, { id: agencyId, subdomain: to }, request),
  };
}

async function move(db: Db, from: string, to: string) {
  if (from === to) throw new Error("The new subdomain is the same as the present one.");
  const alreadyMoved = await findRenamed(db, from, to);
  if (alreadyMoved) return { agencyId: alreadyMoved, isNew: false };
  // A name from before the naming rules, such as "portal", stays open to its own agency.
  const problem = subdomainProblem(to);
  if (problem && !(await hasHadName(db, from, to)))
    throw new Error(`"${to}" ${SUBDOMAIN_RULES[problem]}.`);
  return { agencyId: await renameAgency(db, from, to), isNew: true };
}
