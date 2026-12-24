import { Inject, Injectable } from "@nestjs/common";
import type { InviteClient } from "@cpsdesk/contracts";
import { recordAudit, withTenant, type Actor, type Db } from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";
import { emailTaken, openClient, type OpenClientOutcome } from "./open-client.repository";

/** A client staff bring in themselves. */
@Injectable()
export class ClientInvitesRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  emailTaken(agencyId: string, email: string): Promise<boolean> {
    return withTenant(this.db, agencyId, (tx) => emailTaken(tx, email));
  }

  async create(agencyId: string, input: InviteClient, actor: Actor): Promise<OpenClientOutcome> {
    return withTenant(this.db, agencyId, async (tx) => {
      const outcome = await openClient(tx, agencyId, {
        company: input.company,
        owner: { email: input.ownerEmail, name: input.ownerName, locale: null },
        invitedBy: actor.userId,
      });
      if (outcome.kind === "email_taken") return outcome;
      await recordAudit(tx, agencyId, actor, {
        action: "client.invited",
        targetType: "client_account",
        targetId: outcome.clientId,
        after: { company: input.company, owner: input.ownerEmail },
      });
      return outcome;
    });
  }
}
