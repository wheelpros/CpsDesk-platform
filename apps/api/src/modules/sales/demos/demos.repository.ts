import { Inject, Injectable } from "@nestjs/common";
import type { AuditAction, CreateDemo, DemoLink, MadeDemoLink } from "@cpsdesk/contracts";
import {
  and,
  demoRequests,
  eq,
  isNull,
  recordAudit,
  withTenant,
  type Actor,
  type Db,
  type TenantTx,
} from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";
import type { DemoRequestRow } from "../requests/request-row";

type LinkRef = Pick<DemoLink, "id"> & { company: string | null };

/** What the desk itself keeps about a demo: who it is for, and who changed it. */
@Injectable()
export class DemosRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  findRequest(agencyId: string, id: string): Promise<DemoRequestRow | null> {
    return withTenant(this.db, agencyId, async (tx) => {
      const [row] = await tx.select().from(demoRequests).where(eq(demoRequests.id, id));
      return row ?? null;
    });
  }

  addRequest(
    agencyId: string,
    visitor: CreateDemo,
    made: MadeDemoLink,
    actor: Actor,
  ): Promise<DemoRequestRow> {
    return withTenant(this.db, agencyId, async (tx) => {
      const [row] = await tx
        .insert(demoRequests)
        .values({ agencyId, ...sent(visitor, made) })
        .returning();
      await recordDemo(tx, agencyId, actor, "demo_link.created", made.link, {
        days: made.link.days,
      });
      return row!;
    });
  }

  /** Null when the request has gone, or got a demo in the meantime. */
  answerRequest(
    agencyId: string,
    id: string,
    visitor: CreateDemo,
    made: MadeDemoLink,
    actor: Actor,
  ): Promise<DemoRequestRow | null> {
    return withTenant(this.db, agencyId, async (tx) => {
      const [row] = await tx
        .update(demoRequests)
        .set(sent(visitor, made))
        .where(and(eq(demoRequests.id, id), isNull(demoRequests.demoLinkId)))
        .returning();
      if (!row) return null;
      await recordDemo(tx, agencyId, actor, "demo_link.created", made.link, {
        days: made.link.days,
      });
      return row;
    });
  }

  async record(
    agencyId: string,
    actor: Actor,
    action: AuditAction,
    link: LinkRef,
    after?: { days: number },
  ): Promise<void> {
    await withTenant(this.db, agencyId, (tx) =>
      recordDemo(tx, agencyId, actor, action, link, after),
    );
  }

  /** The request a demo was made for. */
  findRequestOf(agencyId: string, linkId: string): Promise<DemoRequestRow | null> {
    return withTenant(this.db, agencyId, async (tx) => {
      const [row] = await tx.select().from(demoRequests).where(eq(demoRequests.demoLinkId, linkId));
      return row ?? null;
    });
  }

  /** The request stays, ready for another demo. */
  async forget(agencyId: string, id: string, actor: Actor): Promise<void> {
    await withTenant(this.db, agencyId, async (tx) => {
      const [request] = await tx
        .update(demoRequests)
        .set({ demoLinkId: null, demoLinkUrl: null })
        .where(eq(demoRequests.demoLinkId, id))
        .returning({ company: demoRequests.company });
      const company = request?.company ?? null;
      await recordDemo(tx, agencyId, actor, "demo_link.deleted", { id, company });
    });
  }
}

/** A request once its demo is made, with the visitor's details as they were typed for it. */
const sent = (
  { visitorName: name, company, email, businessType }: CreateDemo,
  { link, url }: MadeDemoLink,
) => ({
  name,
  company,
  email,
  businessType,
  status: "demo_sent" as const,
  demoLinkId: link.id,
  demoLinkUrl: url,
});

/** The link lives in the demo site's database, so its company is given here rather than looked up. */
const recordDemo = (
  tx: TenantTx,
  agencyId: string,
  actor: Actor,
  action: AuditAction,
  { id, company }: LinkRef,
  after?: { days: number },
) =>
  recordAudit(tx, agencyId, actor, {
    action,
    targetType: "demo_link",
    targetId: id,
    label: company,
    clientAccountId: null,
    after,
  });
