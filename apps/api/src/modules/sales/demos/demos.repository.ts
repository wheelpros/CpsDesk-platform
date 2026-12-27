import { Inject, Injectable } from "@nestjs/common";
import type { AuditAction, CreateDemo, DemoLink } from "@cpsdesk/contracts";
import {
  demoRequests,
  eq,
  recordAudit,
  withTenant,
  type Actor,
  type Db,
  type TenantTx,
} from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";

type LinkRef = Pick<DemoLink, "id"> & { company: string | null };

/** What the desk itself keeps about a demo: who it is for, and who changed it. */
@Injectable()
export class DemosRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** Someone who didn't use the form joins the requests too, so their details have one home. */
  async addWithRequest(
    agencyId: string,
    { visitorName: name, company, email, businessType }: CreateDemo,
    link: DemoLink,
    actor: Actor,
  ): Promise<void> {
    await withTenant(this.db, agencyId, async (tx) => {
      await tx.insert(demoRequests).values({
        agencyId,
        name,
        company,
        email,
        businessType,
        status: "demo_sent",
        demoLinkId: link.id,
      });
      await recordDemo(tx, agencyId, actor, "demo_link.created", link, { days: link.days });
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

  /** The request stays, ready for another demo. */
  async forget(agencyId: string, id: string, actor: Actor): Promise<void> {
    await withTenant(this.db, agencyId, async (tx) => {
      const [request] = await tx
        .update(demoRequests)
        .set({ demoLinkId: null })
        .where(eq(demoRequests.demoLinkId, id))
        .returning({ company: demoRequests.company });
      const company = request?.company ?? null;
      await recordDemo(tx, agencyId, actor, "demo_link.deleted", { id, company });
    });
  }
}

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
