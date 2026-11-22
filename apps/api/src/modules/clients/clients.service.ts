import { Injectable, NotFoundException } from "@nestjs/common";
import type { Actor } from "@cpsdesk/db";
import type { ClientAccount, CreateClientAccount } from "@cpsdesk/contracts";
import { ClientsRepository, type ClientAccountRow } from "./clients.repository";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

@Injectable()
export class ClientsService {
  constructor(private readonly clients: ClientsRepository) {}

  async list(agencyId: string): Promise<ClientAccount[]> {
    return (await this.clients.list(agencyId)).map(toContract);
  }

  async get(agencyId: string, id: string): Promise<ClientAccount> {
    const row = UUID.test(id) ? await this.clients.findById(agencyId, id) : null;
    if (!row) throw new NotFoundException("Client not found");
    return toContract(row);
  }

  async create(agencyId: string, input: CreateClientAccount, actor: Actor): Promise<ClientAccount> {
    return toContract(await this.clients.create(agencyId, input.name, actor));
  }
}

function toContract(row: ClientAccountRow): ClientAccount {
  return { id: row.id, name: row.name, createdAt: row.createdAt.toISOString() };
}
