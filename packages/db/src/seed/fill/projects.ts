import { and, eq, sql } from "drizzle-orm";
import {
  clientAccounts,
  phaseAssignmentEvents,
  phaseAssignments,
  phaseTeammates,
  projectMembers,
  projectPhases,
  projects,
  users,
} from "../../schema";
import { withTenant, type Db, type TenantTx } from "../../client";
import { demoEmail } from "../data/demo-agencies";
import type { DemoProject, DemoRole } from "../data/demo-projects";
import type { AgencySample } from "./fill-agency";

const dayFrom = (days: number) => {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
};

/**
 * Demo projects, dated around today so the calendars show
 * something. A project already there (by client and title) is left alone.
 */
export async function seedProjects(
  db: Db,
  agencyId: string,
  { projects: demos, mailDomain }: AgencySample,
) {
  await withTenant(db, agencyId, async (tx) => {
    for (const demo of demos) await seedProject(tx, agencyId, mailDomain, demo);
  });
}

async function seedProject(tx: TenantTx, agencyId: string, mailDomain: string, demo: DemoProject) {
  const [client] = await tx
    .select({ id: clientAccounts.id })
    .from(clientAccounts)
    .where(eq(clientAccounts.name, demo.client));
  if (!client) return;
  const [existing] = await tx
    .select({ id: projects.id })
    .from(projects)
    .where(and(eq(projects.clientAccountId, client.id), eq(projects.title, demo.title)));
  if (existing) return;

  const staffId = async (role: DemoRole) => {
    const email = demoEmail(role, mailDomain);
    const [row] = await tx
      .select({ id: users.id })
      .from(users)
      .where(sql`lower(${users.email}) = ${email}`);
    return row!.id;
  };
  const director = await staffId("director");
  const [project] = await tx
    .insert(projects)
    .values({
      agencyId,
      clientAccountId: client.id,
      title: demo.title,
      description: demo.description,
      startDate: dayFrom(demo.start),
      endDate: dayFrom(demo.end),
      status: demo.status,
      progress: demo.progress,
      managerUserId: demo.manager ? await staffId(demo.manager) : null,
      createdBy: director,
    })
    .returning({ id: projects.id });
  for (const role of demo.members) {
    await tx
      .insert(projectMembers)
      .values({ agencyId, projectId: project!.id, userId: await staffId(role) });
  }
  for (const phase of demo.phases) {
    const [row] = await tx
      .insert(projectPhases)
      .values({
        agencyId,
        projectId: project!.id,
        title: phase.title,
        description: phase.description,
        date: phase.day === null ? null : dayFrom(phase.day),
        status: phase.publish ? "published" : "draft",
        isComplete: phase.team.length > 0 && phase.team.every((t) => t.status === "done"),
        createdBy: director,
        clientNotifiedAt: phase.publish && (phase.day ?? 0) <= 0 ? new Date() : null,
      })
      .returning({ id: projectPhases.id });
    for (const teammate of phase.team) {
      const userId = await staffId(teammate.role);
      await tx.insert(phaseTeammates).values({ agencyId, phaseId: row!.id, userId });
      await tx.insert(phaseAssignments).values({
        agencyId,
        phaseId: row!.id,
        userId,
        workNote: teammate.note,
        status: teammate.status,
      });
      await tx
        .insert(phaseAssignmentEvents)
        .values({ agencyId, phaseId: row!.id, userId, status: teammate.status });
    }
  }
}
