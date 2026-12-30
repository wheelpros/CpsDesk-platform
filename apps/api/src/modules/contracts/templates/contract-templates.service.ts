import { Injectable } from "@nestjs/common";
import type {
  ContractTemplate,
  ContractTemplates,
  SaveContractTemplate,
  UpdateContractTemplate,
} from "@cpsdesk/contracts";
import type { Actor } from "@cpsdesk/db";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { isUuid, notFound } from "../../../core/http/not-found";
import { ContractsViewerService } from "../contracts-viewer";
import { ContractTemplatesRepository } from "./contract-templates.repository";

/** Wording the team keeps to start contracts from. For whoever may write contracts. */
@Injectable()
export class ContractTemplatesService {
  constructor(
    private readonly viewers: ContractsViewerService,
    private readonly templates: ContractTemplatesRepository,
  ) {}

  async all(agencyId: string, user: UserRow): Promise<ContractTemplates> {
    await this.viewers.creator(agencyId, user);
    return { items: await this.templates.all(agencyId) };
  }

  async create(
    agencyId: string,
    user: UserRow,
    input: SaveContractTemplate,
    actor: Actor,
  ): Promise<ContractTemplate> {
    await this.viewers.creator(agencyId, user);
    return this.templates.create(agencyId, input, actor);
  }

  async update(
    agencyId: string,
    user: UserRow,
    id: string,
    input: UpdateContractTemplate,
    actor: Actor,
  ): Promise<ContractTemplate> {
    await this.viewers.creator(agencyId, user);
    const saved = isUuid(id) ? await this.templates.update(agencyId, id, input, actor) : null;
    if (!saved) throw notFound();
    return saved;
  }

  async delete(agencyId: string, user: UserRow, id: string, actor: Actor): Promise<void> {
    await this.viewers.creator(agencyId, user);
    const deleted = isUuid(id) && (await this.templates.delete(agencyId, id, actor));
    if (!deleted) throw notFound();
  }
}
