import { and, eq, sql } from "drizzle-orm";
import {
  phaseAssignmentEvents,
  phaseAssignments,
  phaseTeammates,
  projectPhases,
  users,
} from "../../schema";
import { withTenant, type Db } from "../../client";
import { demoEmail } from "../data/demo-agencies";
import type { AgencySample } from "./fill-agency";

/**
 * Puts the Director on one seeded phase. Runs after seedProjects and on
 * databases seeded before it existed; leaves the Director's status alone once
 * they are on it.
 */
export async function seedDashboard(
  db: Db,
  agencyId: string,
  { directorPhase: demo, mailDomain }: AgencySample,
) {
  if (!demo) return;
  await withTenant(db, agencyId, async (tx) => {
    const [phase] = await tx
      .select({ id: projectPhases.id })
      .from(projectPhases)
      .where(eq(projectPhases.title, demo.title));
    const [director] = await tx
      .select({ id: users.id })
      .from(users)
      .where(
        and(
          eq(users.role, "director"),
          sql`lower(${users.email}) = ${demoEmail("director", mailDomain)}`,
        ),
      );
    if (!phase || !director) return;
    await tx
      .insert(phaseTeammates)
      .values({ agencyId, phaseId: phase.id, userId: director.id })
      .onConflictDoNothing();
    const added = await tx
      .insert(phaseAssignments)
      .values({ agencyId, phaseId: phase.id, userId: director.id, workNote: demo.note })
      .onConflictDoNothing()
      .returning({ status: phaseAssignments.status });
    if (added.length) {
      await tx
        .insert(phaseAssignmentEvents)
        .values({ agencyId, phaseId: phase.id, userId: director.id, status: added[0]!.status });
    }
  });
}
