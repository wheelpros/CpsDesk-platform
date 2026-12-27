import { users } from "../../schema";
import { withTenant, type Db } from "../../client";
import { demoEmail, type DemoCast } from "../data/demo-agencies";
import type { DirectorPhase } from "../data/demo-dashboard";
import type { DemoMeetings } from "../data/demo-meetings";
import type { DemoProject } from "../data/demo-projects";
import { seedBranding } from "./branding";
import { seedClients } from "./clients";
import { seedDashboard } from "./dashboard";
import { seedInvitee } from "./invitee";
import { seedMeetings } from "./meetings";
import { seedProjects } from "./projects";

/** What one demo agency holds, wherever its address is. */
export interface AgencySample {
  /** Names its people's mailboxes: "acme" for director@acme.test. Not the agency's address. */
  mailDomain: string;
  cast: DemoCast;
  projects: DemoProject[];
  meetings?: DemoMeetings;
  directorPhase?: DirectorPhase;
}

/** One staff member per role. Once per agency: a second run would add nobody. */
export async function seedStaff(
  db: Db,
  agencyId: string,
  { cast, mailDomain }: AgencySample,
  passwordHash: string,
): Promise<void> {
  await withTenant(db, agencyId, (tx) =>
    tx.insert(users).values(
      cast.people.map((person) => ({
        agencyId,
        kind: "staff" as const,
        role: person.role,
        email: demoEmail(person.role, mailDomain),
        name: person.name,
        passwordHash,
      })),
    ),
  );
}

/**
 * Everything around the staff. It works on the agency it is given and never
 * looks one up by address, so filling one agency can't touch another.
 */
export async function fillAgency(
  db: Db,
  agencyId: string,
  sample: AgencySample,
  passwordHash: string,
): Promise<void> {
  await seedBranding(db, agencyId, sample.cast);
  await seedInvitee(db, agencyId, sample);
  await seedClients(db, agencyId, sample, passwordHash);
  await seedProjects(db, agencyId, sample);
  await seedDashboard(db, agencyId, sample);
  await seedMeetings(db, agencyId, sample);
}
