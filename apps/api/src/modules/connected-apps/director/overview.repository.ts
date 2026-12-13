import { Inject, Injectable } from "@nestjs/common";
import { PAGE_SIZE, type StaffConnectionQuery } from "@cpsdesk/contracts";
import {
  and,
  asc,
  count,
  desc,
  eq,
  oauthGrants as grants,
  sessions,
  users,
  withTenant,
  type Db,
  type TenantTx,
} from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";
import { offsetOf } from "../../../core/http/paging";
import { activeGrant, originSession } from "../grants/active-grants";
import { policyIn, policyRowIn } from "../policy/policy.repository";
import { currentPolicy, selectedApplications } from "../policy/stored-policy";

const owner = eq(users.id, sessions.userId);

/** The policy as the Director sees it, with who holds a live connection. */
export async function overviewIn(tx: TenantTx) {
  const row = await policyRowIn(tx);
  const live = activeGrant(currentPolicy(row).allowed);
  const applications = await tx
    .select({ id: grants.applicationId, connections: count() })
    .from(grants)
    .innerJoin(sessions, originSession)
    .where(live)
    .groupBy(grants.applicationId);
  const people = await tx
    .select({ id: users.id, name: users.name, connections: count() })
    .from(grants)
    .innerJoin(sessions, originSession)
    .innerJoin(users, owner)
    .where(live)
    .groupBy(users.id, users.name)
    .orderBy(asc(users.name), asc(users.id));
  return {
    revision: row?.revision ?? 0,
    staffEnabled: row?.staffEnabled ?? false,
    selected: selectedApplications(row),
    applications,
    people,
  };
}

@Injectable()
export class OverviewRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  overview(agencyId: string) {
    return withTenant(this.db, agencyId, overviewIn);
  }

  page(agencyId: string, { page, userId, applicationId }: StaffConnectionQuery) {
    return withTenant(this.db, agencyId, async (tx) => {
      const where = and(
        activeGrant((await policyIn(tx)).allowed),
        userId ? eq(sessions.userId, userId) : undefined,
        applicationId ? eq(grants.applicationId, applicationId) : undefined,
      );
      const rows = await tx
        .select({
          id: grants.id,
          applicationId: grants.applicationId,
          createdAt: grants.createdAt,
          expiresAt: grants.expiresAt,
          consent: grants.consent,
          person: { id: users.id, name: users.name },
        })
        .from(grants)
        .innerJoin(sessions, originSession)
        .innerJoin(users, owner)
        .where(where)
        .orderBy(desc(grants.createdAt), desc(grants.id))
        .limit(PAGE_SIZE)
        .offset(offsetOf(page));
      const [total] = await tx
        .select({ n: count() })
        .from(grants)
        .innerJoin(sessions, originSession)
        .where(where);
      return { rows, total: total!.n };
    });
  }
}
