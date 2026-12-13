import { ForbiddenException, Injectable } from "@nestjs/common";
import type { ConnectionPage } from "@cpsdesk/contracts";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { isUuid, notFound } from "../../../core/http/not-found";
import { pageFrom } from "../../../core/http/paging";
import { registered } from "../../oauth/clients";
import { pilotScope } from "../../oauth/policy";
import { GrantsRepository } from "../grants/grants.repository";
import { pilotConsent } from "../grants/pilot-consent";

@Injectable()
export class ConnectionsService {
  constructor(private readonly grants: GrantsRepository) {}

  async page(agencyId: string, user: UserRow, page: number): Promise<ConnectionPage> {
    if (user.kind !== "staff") throw new ForbiddenException();
    const { rows, total } = await this.grants.page(agencyId, user.id, page);
    const items = rows.map(({ id, applicationId, createdAt, expiresAt, consent }) => {
      pilotConsent.parse(consent);
      return {
        id,
        applicationId,
        applicationName: registered(applicationId)?.client_name ?? applicationId,
        capabilities: [pilotScope] as [typeof pilotScope],
        connectedAt: createdAt.toISOString(),
        expiresAt: expiresAt.toISOString(),
      };
    });
    return pageFrom(items, total, page);
  }

  async disconnect(agencyId: string, user: UserRow, id: string) {
    if (user.kind !== "staff") throw new ForbiddenException();
    if (!isUuid(id) || !(await this.grants.disconnect(agencyId, user.id, id))) throw notFound();
  }
}
