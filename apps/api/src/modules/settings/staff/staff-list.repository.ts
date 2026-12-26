import { Inject, Injectable } from "@nestjs/common";
import { PAGE_SIZE, type Locale, type StaffQuery, type StaffStatus } from "@cpsdesk/contracts";
import {
  alias,
  and,
  asc,
  count,
  departments,
  eq,
  ilike,
  isNull,
  or,
  sql,
  userPhotos,
  users,
  withTenant,
  type Db,
  type SQL,
  type TenantTx,
} from "@cpsdesk/db";
import { invitationUndeliveredSql } from "../../../core/auth/account-tokens/invitation/invitation-delivery.repository";
import { hasTwoStepSql } from "../../../core/auth/two-step/two-step-set-up.sql";
import { DB } from "../../../core/database/database.module";
import { containsPattern, offsetOf, pageFrom, type Page } from "../../../core/http/paging";
import { managersAbove } from "./managers-above.repository";
import {
  newestInvitationExpiry,
  pendingEmail,
  staffStatusIs,
  staffStatusSql,
} from "./staff-status";

const manager = alias(users, "manager");

const listed = {
  id: users.id,
  name: users.name,
  email: users.email,
  role: users.role,
  status: staffStatusSql,
  emailFailed: invitationUndeliveredSql,
  hasTwoStep: hasTwoStepSql,
  departmentId: departments.id,
  departmentName: departments.name,
  managerId: manager.id,
  managerName: manager.name,
  photoSha256: userPhotos.sha256,
  lastSignInAt: users.lastSignInAt,
  version: users.version,
  locale: users.locale,
  invitationExpiresAt: newestInvitationExpiry,
  pendingEmail,
};

export interface StaffRow {
  id: string;
  name: string;
  email: string;
  role: string | null;
  status: StaffStatus;
  emailFailed: boolean;
  hasTwoStep: boolean;
  departmentId: string | null;
  departmentName: string | null;
  managerId: string | null;
  managerName: string | null;
  photoSha256: string | null;
  lastSignInAt: Date | null;
  version: number;
  locale: Locale | null;
  /** When their newest invitation link stops, or stopped; null once they joined. */
  invitationExpiresAt: Date | null;
  /** The address waiting to be confirmed. */
  pendingEmail: string | null;
}

/** The agency's staff as Settings lists them: the Director first, then by name. */
@Injectable()
export class StaffListRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  async page(agencyId: string, query: StaffQuery): Promise<Page<StaffRow>> {
    const where = and(eq(users.kind, "staff"), ...filtersOf(query));
    return withTenant(this.db, agencyId, async (tx) => {
      const rows = await selectStaff(tx)
        .where(where)
        .orderBy(sql`${users.role} = 'director' desc`, asc(users.name), asc(users.id))
        .limit(PAGE_SIZE)
        .offset(offsetOf(query.page));
      const [{ total }] = (await tx.select({ total: count() }).from(users).where(where)) as [
        { total: number },
      ];
      return pageFrom(rows as StaffRow[], total, query.page);
    });
  }

  /** Whoever in the agency has this address, staff or client. */
  async holderOf(agencyId: string, email: string) {
    const [holder] = await withTenant(this.db, agencyId, (tx) =>
      tx
        .select({ kind: users.kind, status: users.status })
        .from(users)
        .where(sql`lower(${users.email}) = lower(${email})`)
        .limit(1),
    );
    return holder ?? null;
  }

  async find(agencyId: string, id: string): Promise<StaffRow | null> {
    const [row] = await withTenant(this.db, agencyId, (tx) =>
      selectStaff(tx).where(and(eq(users.id, id), eq(users.kind, "staff"))),
    );
    return (row as StaffRow | undefined) ?? null;
  }

  activePeople(agencyId: string) {
    return withTenant(this.db, agencyId, activeStaff);
  }

  /** Active staff and open departments, for the pickers. */
  async options(agencyId: string) {
    return withTenant(this.db, agencyId, async (tx) => ({
      people: await activeStaff(tx),
      departments: await tx
        .select({ id: departments.id, name: departments.name })
        .from(departments)
        .where(isNull(departments.archivedAt))
        .orderBy(asc(departments.name)),
    }));
  }

  managersAbove(agencyId: string, id: string): Promise<string[]> {
    return withTenant(this.db, agencyId, (tx) => managersAbove(tx, id));
  }
}

async function activeStaff(tx: TenantTx) {
  const people = await tx
    .select({ id: users.id, name: users.name, role: users.role })
    .from(users)
    .where(and(eq(users.kind, "staff"), eq(users.status, "active")))
    .orderBy(asc(users.name));
  return people.map((person) => ({ ...person, role: person.role! }));
}

function selectStaff(tx: TenantTx) {
  return tx
    .select(listed)
    .from(users)
    .leftJoin(departments, eq(departments.id, users.departmentId))
    .leftJoin(manager, eq(manager.id, users.reportsTo))
    .leftJoin(userPhotos, eq(userPhotos.userId, users.id));
}

function filtersOf(query: StaffQuery): (SQL | undefined)[] {
  const pattern = query.search ? containsPattern(query.search) : null;
  return [
    pattern ? or(ilike(users.name, pattern), ilike(users.email, pattern)) : undefined,
    query.role ? eq(users.role, query.role) : undefined,
    query.departmentId ? eq(users.departmentId, query.departmentId) : undefined,
    query.status ? staffStatusIs(query.status) : undefined,
  ];
}
