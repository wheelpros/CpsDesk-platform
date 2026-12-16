import { Inject, Injectable } from "@nestjs/common";
import { recordAudit, type Actor, type Db } from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";
import { appName } from "../../oauth/clients";
import { withPilotTenant } from "../../oauth/pilot-tenant.repository";

/** A refused app leaves no grant, so its Tracking entry is the only lasting record. */
@Injectable()
export class RefusalsRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  record(agencyId: string, applicationId: string, actor: Actor) {
    return withPilotTenant(this.db, agencyId, (tx) =>
      recordAudit(tx, agencyId, actor, {
        action: "connected_app.refused",
        targetType: "connected_app",
        label: appName(applicationId),
        clientAccountId: null,
      }),
    );
  }
}
