import { Inject, Injectable } from "@nestjs/common";
import type { Department } from "@cpsdesk/contracts";
import {
  asc,
  departments,
  eq,
  recordAudit,
  sql,
  users,
  withTenant,
  type Actor,
  type Db,
  type TenantTx,
} from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";
import { isUniqueViolation } from "../../../core/database/unique-violation";

/** "taken" when another department already has the name, ignoring case. */
export type DepartmentWrite = Department | "taken" | null;

const listed = {
  id: departments.id,
  name: departments.name,
  archived: sql<boolean>`${departments.archivedAt} is not null`,
  people: sql<number>`(select count(*)::int from ${users} where ${users.departmentId} = ${departments.id})`,
};

@Injectable()
export class DepartmentsRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  list(agencyId: string): Promise<Department[]> {
    return withTenant(this.db, agencyId, (tx) =>
      tx
        .select(listed)
        .from(departments)
        .orderBy(sql`${departments.archivedAt} is not null`, asc(departments.name)),
    );
  }

  async create(agencyId: string, name: string, actor: Actor): Promise<DepartmentWrite> {
    return unlessTaken(() =>
      withTenant(this.db, agencyId, async (tx) => {
        const [row] = await tx
          .insert(departments)
          .values({ agencyId, name })
          .returning({ id: departments.id });
        await recordAudit(tx, agencyId, actor, {
          action: "department.created",
          targetType: "department",
          targetId: row!.id,
          after: { name },
        });
        return find(tx, row!.id);
      }),
    );
  }

  async rename(agencyId: string, id: string, name: string, actor: Actor): Promise<DepartmentWrite> {
    return unlessTaken(() =>
      withTenant(this.db, agencyId, async (tx) => {
        const [before] = await tx
          .select({ name: departments.name })
          .from(departments)
          .where(eq(departments.id, id))
          .for("update");
        if (!before) return null;
        await tx.update(departments).set({ name }).where(eq(departments.id, id));
        await recordAudit(tx, agencyId, actor, {
          action: "department.renamed",
          targetType: "department",
          targetId: id,
          before: { name: before.name },
          after: { name },
        });
        return find(tx, id);
      }),
    );
  }

  async setArchived(
    agencyId: string,
    id: string,
    archived: boolean,
    actor: Actor,
  ): Promise<Department | null> {
    return withTenant(this.db, agencyId, async (tx) => {
      const [row] = await tx
        .update(departments)
        .set({ archivedAt: archived ? new Date() : null })
        .where(eq(departments.id, id))
        .returning({ id: departments.id });
      if (!row) return null;
      await recordAudit(tx, agencyId, actor, {
        action: archived ? "department.archived" : "department.restored",
        targetType: "department",
        targetId: id,
      });
      return find(tx, id);
    });
  }
}

async function find(tx: TenantTx, id: string): Promise<Department | null> {
  const [row] = await tx.select(listed).from(departments).where(eq(departments.id, id));
  return row ?? null;
}

async function unlessTaken(write: () => Promise<Department | null>): Promise<DepartmentWrite> {
  try {
    return await write();
  } catch (error) {
    if (isUniqueViolation(error)) return "taken";
    throw error;
  }
}
