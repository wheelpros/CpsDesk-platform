import { Inject, Injectable } from "@nestjs/common";
import {
  and,
  asc,
  eq,
  ne,
  projects,
  recordAudit,
  sql,
  withTenant,
  type Actor,
  type Db,
} from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";

export interface ManagedProject {
  id: string;
  title: string;
}

/** The unfinished projects someone manages. */
@Injectable()
export class ProjectWorkRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  async managedBy(agencyId: string, userId: string): Promise<ManagedProject[]> {
    return withTenant(this.db, agencyId, (tx) =>
      tx
        .select({ id: projects.id, title: projects.title })
        .from(projects)
        .where(unfinishedOf(userId))
        .orderBy(asc(sql`lower(${projects.title})`), asc(projects.id)),
    );
  }

  /** A new version for each, so a project form opened before this is refused as outdated. */
  async replace(agencyId: string, from: string, to: string, actor: Actor) {
    return withTenant(this.db, agencyId, async (tx) => {
      const moved = await tx
        .update(projects)
        .set({ managerUserId: to, version: sql`${projects.version} + 1`, updatedAt: new Date() })
        .where(unfinishedOf(from))
        .returning({ id: projects.id, title: projects.title });
      for (const project of moved) {
        await recordAudit(tx, agencyId, actor, {
          action: "project.updated",
          targetType: "project",
          targetId: project.id,
          before: { managerUserId: from },
          after: { managerUserId: to },
        });
      }
      return moved;
    });
  }
}

const unfinishedOf = (userId: string) =>
  and(eq(projects.managerUserId, userId), ne(projects.status, "completed"));
