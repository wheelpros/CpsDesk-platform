import { ConflictException, Injectable } from "@nestjs/common";
import type { ClientProfile, DeleteClient, UpdateClientDetails } from "@cpsdesk/contracts";
import type { Actor } from "@cpsdesk/db";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { notFound } from "../../../core/http/not-found";
import { StorageService } from "../../../core/storage/storage.service";
import { ClientDetailsRepository } from "./client-details.repository";
import { ClientsService } from "../clients.service";

/** Changing what a client's profile says, the viewer's private note, and deleting the client. */
@Injectable()
export class ClientDetailsService {
  constructor(
    private readonly clients: ClientsService,
    private readonly details: ClientDetailsRepository,
    private readonly storage: StorageService,
  ) {}

  async update(
    agencyId: string,
    viewer: UserRow,
    id: string,
    input: UpdateClientDetails,
    actor: Actor,
  ): Promise<ClientProfile> {
    const { account } = await this.clients.visible(agencyId, viewer, id);
    await this.details.update(agencyId, account.id, input, actor);
    return this.clients.profile(agencyId, viewer, id);
  }

  async saveNote(agencyId: string, viewer: UserRow, id: string, body: string, actor: Actor) {
    const { account } = await this.clients.visible(agencyId, viewer, id);
    await this.details.saveNote(agencyId, account.id, viewer.id, body, actor);
  }

  async delete(agencyId: string, viewer: UserRow, id: string, input: DeleteClient, actor: Actor) {
    const { account } = await this.clients.visible(agencyId, viewer, id);
    const outcome = await this.details.delete(agencyId, account.id, input.ownerEmail, actor);
    if (outcome.kind === "gone") throw notFound();
    if (outcome.kind === "changed") {
      throw new ConflictException(
        "This client's owner has changed. Reload the page and try again.",
      );
    }
    await this.storage.removeQuietly(outcome.fileKeys);
  }
}
