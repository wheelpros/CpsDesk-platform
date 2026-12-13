import { Inject, Injectable } from "@nestjs/common";
import {
  and,
  asc,
  clientAccounts,
  eq,
  inArray,
  sql,
  users,
  withTenant,
  type Db,
} from "@cpsdesk/db";
import type { UserRow } from "../../core/auth/sessions/sessions.repository";
import { DB } from "../../core/database/database.module";
import { clientScope } from "./project-scope";
import type { StaffViewer } from "./project-viewer";

const isActiveStaff = and(eq(users.kind, "staff"), eq(users.status, "active"));

/** The people and clients the project pickers choose from. */
@Injectable()
export class ProjectPeopleRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** Clients the viewer may put a project under, by name. */
  async clientsFor(agencyId: string, viewer: StaffViewer, id?: string) {
    return withTenant(this.db, agencyId, (tx) =>
      tx
        .select({ id: clientAccounts.id, name: clientAccounts.name })
        .from(clientAccounts)
        .where(and(clientScope(viewer), id ? eq(clientAccounts.id, id) : undefined))
        .orderBy(asc(sql`lower(${clientAccounts.name})`), asc(clientAccounts.id)),
    );
  }

  /** Active staff, whole rows, so their permissions can be decided. */
  async activeStaff(agencyId: string, ids?: readonly string[]): Promise<UserRow[]> {
    if (ids && !ids.length) return [];
    return withTenant(this.db, agencyId, (tx) =>
      tx
        .select()
        .from(users)
        .where(and(isActiveStaff, ids ? inArray(users.id, [...ids]) : undefined))
        .orderBy(asc(users.name), asc(users.id)),
    );
  }

  /**
   * Who can work on a phase of a project: active staff on the client's
   * team, the project's members, and its manager when allowed to be one.
   */
  async phasePool(
    agencyId: string,
    project: { id: string; clientAccountId: string },
    manager: string | null,
  ): Promise<UserRow[]> {
    return withTenant(this.db, agencyId, (tx) =>
      tx
        .select()
        .from(users)
        .where(
          and(
            isActiveStaff,
            sql`(exists (select 1 from client_staff cs
                where cs.client_account_id = ${project.clientAccountId} and cs.user_id = "users"."id")
              or exists (select 1 from project_members pm
                where pm.project_id = ${project.id} and pm.user_id = "users"."id")
              or "users"."id" = ${manager})`,
          ),
        )
        .orderBy(asc(users.name), asc(users.id)),
    );
  }

  async person(agencyId: string, id: string): Promise<UserRow | null> {
    const [row] = await withTenant(this.db, agencyId, (tx) =>
      tx.select().from(users).where(eq(users.id, id)),
    );
    return row ?? null;
  }
}
