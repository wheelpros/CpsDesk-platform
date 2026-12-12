import { BadRequestException, ConflictException, Injectable } from "@nestjs/common";
import type { MergePreview } from "@cpsdesk/contracts";
import type { Actor } from "@cpsdesk/db";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { isUuid, notFound } from "../../../core/http/not-found";
import { ClientAccountsRepository } from "./client-accounts.repository";
import { ClientMergeRepository } from "./client-merge.repository";
import { ClientsService } from "../clients.service";

const TOO_MANY =
  "Together they'd have more people than an account can, counting pending invitations. Remove someone first.";

@Injectable()
export class ClientAccountsService {
  constructor(
    private readonly clients: ClientsService,
    private readonly accounts: ClientAccountsRepository,
    private readonly merges: ClientMergeRepository,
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

  async mergePreview(
    agencyId: string,
    viewer: UserRow,
    clientId: string,
    sourceId: string,
  ): Promise<MergePreview> {
    const [target, source] = await this.bothVisible(agencyId, viewer, clientId, sourceId);
    const plan = await this.merges.plan(agencyId, target, source);
    if (!plan) throw notFound();
    return plan;
  }

  async merge(
    agencyId: string,
    viewer: UserRow,
    clientId: string,
    sourceId: string,
    actor: Actor,
  ): Promise<void> {
    const [target, source] = await this.bothVisible(agencyId, viewer, clientId, sourceId);
    const outcome = await this.merges.merge(agencyId, target, source, actor);
    if (outcome === "gone") throw notFound();
    if (outcome === "too_many") throw new ConflictException(TOO_MANY);
  }

  private async bothVisible(
    agencyId: string,
    viewer: UserRow,
    targetId: string,
    sourceId: string,
  ): Promise<[string, string]> {
    const target = await this.clients.visible(agencyId, viewer, targetId);
    const source = await this.clients.visible(agencyId, viewer, sourceId);
    if (target.account.id === source.account.id) {
      throw new BadRequestException("Pick a different account to merge in");
    }
    return [target.account.id, source.account.id];
  }
}
