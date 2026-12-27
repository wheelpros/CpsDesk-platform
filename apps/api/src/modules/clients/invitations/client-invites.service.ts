import { ConflictException, Injectable } from "@nestjs/common";
import type { CreatedClient, InviteClient } from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { ClientInvitesRepository } from "./client-invites.repository";
import { InvitationMailer } from "../../../core/auth/account-tokens/invitation/invitation.mailer";
import { CLIENT_INVITATION_DAYS } from "../../../core/auth/account-tokens/invitation/invitation-lifetimes";

const TAKEN = "This email already has an account here";

/**
 * Staff adding a client without a sign-up. Gated like approving one
 * (clients.approve): the same people decide who becomes a client.
 */
@Injectable()
export class ClientInvitesService {
  constructor(
    private readonly invites: ClientInvitesRepository,
    private readonly mailer: InvitationMailer,
  ) {}

  /** Refuses an address that already signs in here, before anything is proposed. */
  async assertFree(agencyId: string, ownerEmail: string) {
    if (await this.invites.emailTaken(agencyId, ownerEmail)) throw new ConflictException(TAKEN);
  }

  async invite(
    agency: AgencyRow,
    inviter: UserRow,
    input: InviteClient,
    actor: Actor,
  ): Promise<CreatedClient> {
    const outcome = await this.invites.create(agency.id, input, actor);
    if (outcome.kind === "email_taken") {
      throw new ConflictException(TAKEN);
    }
    this.mailer.send(agency, {
      to: { email: input.ownerEmail, name: input.ownerName, locale: null },
      inviter: inviter.name,
      token: outcome.token,
      days: CLIENT_INVITATION_DAYS,
    });
    return { id: outcome.clientId };
  }
}
