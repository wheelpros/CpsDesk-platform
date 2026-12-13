import { Inject, Injectable } from "@nestjs/common";
import { PAGE_SIZE } from "@cpsdesk/contracts";
import {
  and,
  count,
  desc,
  eq,
  gt,
  isNull,
  oauthGrants as grants,
  sessions,
  sql,
  withTenant,
  type Db,
} from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";
import { offsetOf } from "../../../core/http/paging";
import type { PilotConsent } from "./pilot-consent";

interface Approval {
  sessionId: string;
  applicationId: string;
  providerHash: string;
  expiresAt: Date;
  consent: PilotConsent;
}

const connectionFields = {
  id: grants.id,
  applicationId: grants.applicationId,
  createdAt: grants.createdAt,
  expiresAt: grants.expiresAt,
  consent: grants.consent,
};

const origin = eq(sessions.id, grants.sessionId);

function activeFor(userId: string) {
  return and(
    eq(sessions.userId, userId),
    isNull(sessions.revokedAt),
    isNull(grants.revokedAt),
    gt(grants.expiresAt, sql`now()`),
  );
}

@Injectable()
export class GrantsRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  async create(agencyId: string, approval: Approval) {
    await withTenant(this.db, agencyId, (tx) =>
      tx.insert(grants).values({ agencyId, ...approval }),
    );
  }

  async active(agencyId: string, userId: string, providerHash: string) {
    const [grant] = await withTenant(this.db, agencyId, (tx) =>
      tx
        .select({ applicationId: grants.applicationId, consent: grants.consent })
        .from(grants)
        .innerJoin(sessions, origin)
        .where(and(activeFor(userId), eq(grants.providerHash, providerHash))),
    );
    return grant;
  }

  async revoke(agencyId: string, providerHash: string) {
    await withTenant(this.db, agencyId, (tx) =>
      tx
        .update(grants)
        .set({ revokedAt: sql`now()` })
        .where(and(eq(grants.providerHash, providerHash), isNull(grants.revokedAt))),
    );
  }

  page(agencyId: string, userId: string, page: number) {
    const where = activeFor(userId);
    return withTenant(this.db, agencyId, async (tx) => {
      const rows = await tx
        .select(connectionFields)
        .from(grants)
        .innerJoin(sessions, origin)
        .where(where)
        .orderBy(desc(grants.createdAt), desc(grants.id))
        .limit(PAGE_SIZE)
        .offset(offsetOf(page));
      const [total] = await tx
        .select({ n: count() })
        .from(grants)
        .innerJoin(sessions, origin)
        .where(where);
      return { rows, total: total!.n };
    });
  }

  async disconnect(agencyId: string, userId: string, id: string) {
    const [changed] = await withTenant(this.db, agencyId, (tx) =>
      tx
        .update(grants)
        .set({ revokedAt: sql`now()` })
        .from(sessions)
        .where(and(eq(grants.id, id), origin, activeFor(userId)))
        .returning({ id: grants.id }),
    );
    return !!changed;
  }
}
