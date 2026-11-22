import { Injectable } from "@nestjs/common";
import type { Actor } from "@cpsdesk/db";
import type {
  ClientAccount,
  ClientPage,
  ClientProfile,
  CreateClientAccount,
  PageQuery,
} from "@cpsdesk/contracts";
import type { UserRow } from "../../core/auth/sessions.repository";
import { isUuid, notFound } from "../../core/http/not-found";
import { pageFrom } from "../../core/http/paging";
import { ClientScopeService } from "./client-scope";
import { ClientsRepository, type ClientRecord } from "./clients.repository";

@Injectable()
export class ClientsService {
  constructor(
    private readonly clients: ClientsRepository,
    private readonly scopes: ClientScopeService,
  ) {}

  async page(agencyId: string, viewer: UserRow, query: PageQuery): Promise<ClientPage> {
    const scope = await this.scopes.of(agencyId, viewer);
    const { rows, total } = await this.clients.page(agencyId, scope, query);
    const items = rows.map((row) => ({ ...row, createdAt: row.createdAt.toISOString() }));
    return pageFrom(items, total, query.page);
  }

  async profile(agencyId: string, viewer: UserRow, id: string): Promise<ClientProfile> {
    return toProfile(await this.visible(agencyId, viewer, id));
  }

  /** The client, if the viewer may see it. Otherwise the same 404 as a missing one. */
  async visible(agencyId: string, viewer: UserRow, id: string): Promise<ClientRecord> {
    if (!isUuid(id)) throw notFound();
    const scope = await this.scopes.of(agencyId, viewer);
    const record = await this.clients.findVisible(agencyId, id, scope);
    if (!record) throw notFound();
    return record;
  }

  async create(agencyId: string, input: CreateClientAccount, actor: Actor): Promise<ClientAccount> {
    const row = await this.clients.create(agencyId, input.name, actor);
    return { id: row.id, name: row.name, createdAt: row.createdAt.toISOString() };
  }
}

function toProfile({ account, owner, people }: ClientRecord): ClientProfile {
  const ordered = [...people].sort(
    (a, b) => Number(b.user.id === owner?.id) - Number(a.user.id === owner?.id),
  );
  return {
    id: account.id,
    name: account.name,
    createdAt: account.createdAt.toISOString(),
    website: account.website,
    description: account.description,
    owner: owner && {
      id: owner.id,
      name: owner.name,
      email: owner.email,
      phone: owner.phone,
      whatsapp: owner.whatsapp,
    },
    people: ordered.map(({ user, status }) => ({
      id: user.id,
      name: user.name,
      email: user.email,
      isOwner: user.id === owner?.id,
      status,
      joinedAt: user.createdAt.toISOString(),
    })),
  };
}
