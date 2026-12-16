import { describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { withTenant } from "../src/client";
import {
  clientAccounts,
  phaseAssignments,
  phaseTeammates,
  projectPhases,
  projects,
  storedFiles,
  users,
} from "../src/schema";
import { postgresError } from "./support/postgres-error";
import { seededDatabase } from "./support/seeded-database";

const db = seededDatabase();

describe("projects", () => {
  async function project(agencyId: string, values: Partial<typeof projects.$inferInsert> = {}) {
    return withTenant(db.owner.db, agencyId, async (tx) => {
      const [account] = await tx.select().from(clientAccounts);
      const [row] = await tx
        .insert(projects)
        .values({
          agencyId,
          clientAccountId: account!.id,
          title: "Launch",
          startDate: "2026-01-01",
          endDate: "2026-02-01",
          ...values,
        })
        .returning();
      return row!;
    });
  }

  const file = (
    projectId: string,
    phaseId: string | null,
    purpose: "phase_team" | "phase_gallery",
  ) => ({
    agencyId: db.acme,
    projectId,
    phaseId,
    purpose,
    name: "brief.pdf",
    contentType: "application/pdf",
    sizeBytes: 10,
    sha256: "0".repeat(64),
    storageKey: `agencies/${db.acme}/test/${crypto.randomUUID()}`,
  });

  it("end on or after they start", async () => {
    expect(await postgresError(project(db.acme, { endDate: "2025-12-31" }))).toMatch(
      /projects_dates_check/,
    );
  });

  it("can't belong to another agency's client", async () => {
    const [betaAccount] = await withTenant(db.owner.db, db.beta, (tx) =>
      tx.select().from(clientAccounts),
    );
    expect(await postgresError(project(db.acme, { clientAccountId: betaAccount!.id }))).toMatch(
      /projects_client_fk/,
    );
  });

  it.each([
    ["acme", "beta"],
    ["beta", "acme"],
  ] as const)(
    "isolates %s projects from %s and rolls back a failed reassignment",
    async (own, other) => {
      const local = await project(db[own]);
      const foreign = await project(db[other]);
      const byId = (id: string) => eq(projects.id, id);
      expect(await db.app.db.select().from(projects).where(byId(local.id))).toEqual([]);
      await withTenant(db.app.db, db[own], async (tx) => {
        expect(await tx.select().from(projects).where(byId(foreign.id))).toEqual([]);
        expect(
          await tx.update(projects).set({ title: "Hidden" }).where(byId(foreign.id)).returning(),
        ).toEqual([]);
      });

      const reassign = withTenant(db.app.db, db[own], async (tx) => {
        const changed = await tx
          .update(projects)
          .set({ title: "Edited" })
          .where(byId(local.id))
          .returning();
        expect(changed).toHaveLength(1);
        await tx
          .update(projects)
          .set({ clientAccountId: foreign.clientAccountId })
          .where(byId(local.id));
      });
      expect(await postgresError(reassign)).toMatch(/projects_client_fk/);
      for (const original of [local, foreign]) {
        const rows = await withTenant(db.app.db, original.agencyId, (tx) =>
          tx.select().from(projects).where(byId(original.id)),
        );
        expect(rows).toEqual([original]);
      }
    },
  );

  it("keep phase links to web addresses", async () => {
    const { id } = await project(db.acme);
    const write = withTenant(db.owner.db, db.acme, (tx) =>
      tx
        .insert(projectPhases)
        .values({ agencyId: db.acme, projectId: id, title: "X", link: "javascript:alert(1)" }),
    );
    expect(await postgresError(write)).toMatch(/project_phases_link_check/);
  });

  it("take their phases, team, assignments and file rows with them", async () => {
    const { id } = await project(db.acme);
    const phaseId = await withTenant(db.owner.db, db.acme, async (tx) => {
      const [director] = await tx.select().from(users).where(eq(users.role, "director"));
      const [phase] = await tx
        .insert(projectPhases)
        .values({ agencyId: db.acme, projectId: id, title: "Design" })
        .returning();
      await tx
        .insert(phaseTeammates)
        .values({ agencyId: db.acme, phaseId: phase!.id, userId: director!.id });
      await tx
        .insert(phaseAssignments)
        .values({ agencyId: db.acme, phaseId: phase!.id, userId: director!.id });
      await tx.insert(storedFiles).values(file(id, phase!.id, "phase_team"));
      return phase!.id;
    });
    await withTenant(db.owner.db, db.acme, (tx) => tx.delete(projects).where(eq(projects.id, id)));
    const left = await withTenant(db.owner.db, db.acme, async (tx) => ({
      phases: await tx.select().from(projectPhases).where(eq(projectPhases.id, phaseId)),
      teammates: await tx.select().from(phaseTeammates).where(eq(phaseTeammates.phaseId, phaseId)),
      assignments: await tx
        .select()
        .from(phaseAssignments)
        .where(eq(phaseAssignments.phaseId, phaseId)),
      files: await tx.select().from(storedFiles).where(eq(storedFiles.projectId, id)),
    }));
    expect(left).toEqual({ phases: [], teammates: [], assignments: [], files: [] });
  });

  it("only give an assignment to a teammate of the phase", async () => {
    const { id } = await project(db.acme);
    const write = withTenant(db.owner.db, db.acme, async (tx) => {
      const [director] = await tx.select().from(users).where(eq(users.role, "director"));
      const [phase] = await tx
        .insert(projectPhases)
        .values({ agencyId: db.acme, projectId: id, title: "Build" })
        .returning();
      await tx
        .insert(phaseAssignments)
        .values({ agencyId: db.acme, phaseId: phase!.id, userId: director!.id });
    });
    expect(await postgresError(write)).toMatch(/phase_assignments_teammate_fk/);
  });

  it("keep phase files on a phase", async () => {
    const { id } = await project(db.acme);
    const write = withTenant(db.owner.db, db.acme, (tx) =>
      tx.insert(storedFiles).values(file(id, null, "phase_gallery")),
    );
    expect(await postgresError(write)).toMatch(/stored_files_purpose_check/);
  });
});
