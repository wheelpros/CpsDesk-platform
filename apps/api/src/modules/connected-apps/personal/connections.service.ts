import { ForbiddenException, Injectable } from "@nestjs/common";
import type { ConnectionPage } from "@cpsdesk/contracts";
import type { Actor } from "@cpsdesk/db";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { isUuid, notFound } from "../../../core/http/not-found";
import { pageFrom } from "../../../core/http/paging";
import { GrantsRepository } from "../grants/grants.repository";
import { toConnection } from "../grants/connection-view";

@Injectable()
export class ConnectionsService {
  constructor(private readonly grants: GrantsRepository) {}

  async page(agencyId: string, user: UserRow, page: number): Promise<ConnectionPage> {
    if (user.kind !== "staff") throw new ForbiddenException();
    const { rows, total, enabled } = await this.grants.page(agencyId, user.id, page);
    return { ...pageFrom(rows.map(toConnection), total, page), enabled };
  }

  async disconnect(agencyId: string, user: UserRow, id: string, actor: Actor) {
    if (user.kind !== "staff") throw new ForbiddenException();
    if (!isUuid(id) || !(await this.grants.disconnect(agencyId, user.id, id, actor)))
      throw notFound();
  }
}
