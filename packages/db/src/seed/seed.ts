import { hash } from "@node-rs/argon2";
import { agencies, users } from "../schema";
import { withTenant, type Db } from "../client";
import { seedDashboard } from "./seed-dashboard";
import { seedMeetings } from "./seed-meetings";
import { seedProjects } from "./seed-projects";
import { demoAgencies, demoEmail, type DemoAgency } from "./data/demo-agencies";
import { agencyIdOf } from "./agency-id";
import { seedClients } from "./seed-clients";
import { seedBranding } from "./seed-branding";
import { seedInvitee } from "./seed-invitee";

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
  for (const a of agencyList) {
    const [row] = await db
      .insert(agencies)
      .values({
        subdomain: a.subdomain,
        name: a.name,
        nameAr: a.nameAr,
        defaultLocale: a.defaultLocale,
        timeZone: a.timeZone,
      })
      .onConflictDoNothing({ target: agencies.subdomain })
      .returning({ id: agencies.id });
    await seedBranding(db, a);
    await seedInvitee(db, a);
    if (row) {
      ids[a.subdomain] = row.id;
      await withTenant(db, row.id, (tx) =>
        tx.insert(users).values(
          a.people.map((person) => ({
            agencyId: row.id,
            kind: "staff" as const,
            role: person.role,
            email: demoEmail(person.role, a.subdomain),
            name: person.name,
            passwordHash,
          })),
        ),
      );
    }
    await seedClients(db, a, passwordHash);
    const agencyId = await agencyIdOf(db, a.subdomain);
    await seedProjects(db, agencyId, a.subdomain);
    await seedDashboard(db, agencyId, a.subdomain);
    await seedMeetings(
      db,
      agencyId,
      a.subdomain,
      a.clients.map((client) => client.name),
    );
  }
  return ids;
}
