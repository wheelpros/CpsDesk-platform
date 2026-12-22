import { ConflictException, Injectable } from "@nestjs/common";
import type { Actor } from "@cpsdesk/db";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { isUuid, notFound } from "../../../core/http/not-found";
import { ClientAccountsRepository } from "./client-accounts.repository";
import { ClientsService } from "../clients.service";
import { ApprovalHandoverNotifier } from "../team/approval-handover.notifier";

@Injectable()
export class ClientAccountsService {
  constructor(
    private readonly clients: ClientsService,
    private readonly accounts: ClientAccountsRepository,
    private readonly handover: ApprovalHandoverNotifier,
  ) {}

  async removePerson(
    agencyId: string,
    viewer: UserRow,
    clientId: string,
    personId: string,
    actor: Actor,
  ): Promise<void> {
    const { account } = await this.clients.visible(agencyId, viewer, clientId);
    if (!isUuid(personId)) throw notFound();
    const outcome = await this.accounts.removePerson(agencyId, account.id, personId, actor);
    if (outcome === "gone") throw notFound();
    if (outcome === "owner") {
      throw new ConflictException("Make someone else the owner before removing this person");
    }
    await this.handover.handedOver(agencyId, outcome);
  }

  async changeOwner(
    agencyId: string,
    viewer: UserRow,
    clientId: string,
    personId: string,
    actor: Actor,
  ): Promise<void> {
    const { account } = await this.clients.visible(agencyId, viewer, clientId);
    const outcome = await this.accounts.changeOwner(agencyId, account.id, personId, actor);
    if (outcome === "gone") throw notFound();
    if (outcome === "already_owner")
      throw new ConflictException("This person is already the owner");
    if (outcome === "not_joined") {
      throw new ConflictException("Only someone who has set up their account can be the owner");
    }
  }
}
