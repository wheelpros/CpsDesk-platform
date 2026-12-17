import { ForbiddenException, Injectable } from "@nestjs/common";
import type { ConnectionPage } from "@cpsdesk/contracts";
import type { Actor } from "@cpsdesk/db";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { isUuid, notFound } from "../../../core/http/not-found";
import { pageFrom } from "../../../core/http/paging";
import { AccessCatalog } from "../../oauth/access-catalog";
import { GrantsRepository } from "../grants/grants.repository";
import { toConnection } from "../grants/connection-view";

@Injectable()
export class ConnectionsService {
  constructor(
    private readonly grants: GrantsRepository,
    private readonly catalog: AccessCatalog,
  ) {}

  async page(agencyId: string, user: UserRow, page: number): Promise<ConnectionPage> {
    if (user.kind === "client" && !this.catalog.clientsEnabled) throw new ForbiddenException();
    const { rows, total, enabled, access } = await this.grants.page(
      agencyId,
      user.id,
      page,
      user.kind,
    );
    const items = rows.map((row) =>
      toConnection(row, this.catalog.within(access.get(row.applicationId) ?? [])),
    );
    return { ...pageFrom(items, total, page), enabled };
  }

  async disconnect(agencyId: string, user: UserRow, id: string, actor: Actor) {
    if (user.kind === "client" && !this.catalog.clientsEnabled) throw new ForbiddenException();
    if (!isUuid(id) || !(await this.grants.disconnect(agencyId, user.id, id, actor, user.kind)))
      throw notFound();
  }
}
