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
import type { UserRow } from "../../core/auth/sessions.repository";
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

  async person(agencyId: string, id: string): Promise<UserRow | null> {
    const [row] = await withTenant(this.db, agencyId, (tx) =>
      tx.select().from(users).where(eq(users.id, id)),
    );
    return row ?? null;
  }
}
