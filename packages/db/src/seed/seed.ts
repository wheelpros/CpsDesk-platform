import { hash } from "@node-rs/argon2";
import { agencies } from "../schema";
import type { Db } from "../client";
import { agencyIdOf } from "./agency-id";
import { demoAgencies, type DemoAgency } from "./data/demo-agencies";
import { directorPhases } from "./data/demo-dashboard";
import { demoMeetings } from "./data/demo-meetings";
import { demoProjects } from "./data/demo-projects";
import { fillAgency, seedStaff, type AgencySample } from "./fill/fill-agency";
import { seedInvitee } from "./fill/invitee";

/** Development and test only. Never used outside a seeded local or test database. */
export const DEMO_PASSWORD = "demo-password-1";

/**
 * Inserts the demo agencies. Run as cps_owner; idempotent on subdomain, and
 * branding, clients and the invitee are refreshed every run.
 */
export async function seedDemo(
  db: Db,
  password = DEMO_PASSWORD,
  agencyList: readonly DemoAgency[] = demoAgencies,
): Promise<Record<string, string>> {
  const ids: Record<string, string> = {};
  const passwordHash = await hash(password);
  for (const agency of agencyList) {
    const sample = sampleOf(agency);
    const [added] = await db
      .insert(agencies)
      .values({
        subdomain: agency.subdomain,
        name: agency.name,
        nameAr: agency.nameAr,
        defaultLocale: agency.defaultLocale,
        timeZone: agency.timeZone,
      })
      .onConflictDoNothing({ target: agencies.subdomain })
      .returning({ id: agencies.id });
    if (added) {
      ids[agency.subdomain] = added.id;
      await seedStaff(db, added.id, sample, passwordHash);
    }
    const agencyId = added?.id ?? (await agencyIdOf(db, agency.subdomain));
    await seedInvitee(db, agencyId, agency);
    await fillAgency(db, agencyId, sample, passwordHash);
  }
  return ids;
}

/** A test agency's people are named after its address, and its work is looked up by it. */
const sampleOf = (agency: DemoAgency): AgencySample => ({
  mailDomain: agency.subdomain,
  cast: agency,
  projects: demoProjects[agency.subdomain] ?? [],
  meetings: demoMeetings[agency.subdomain],
  directorPhase: directorPhases[agency.subdomain],
});
