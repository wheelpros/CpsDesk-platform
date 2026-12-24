import { Injectable } from "@nestjs/common";
import type { OpenTimes, OpenTimesQuery } from "@cpsdesk/contracts";
import { OpenTimesService } from "../availability/open-times.service";
import { ClientHostsService } from "./client-hosts.service";

/** The open times of the people who host a client account's meetings. */
@Injectable()
export class ClientOpenTimesService {
  constructor(
    private readonly hosts: ClientHostsService,
    private readonly openTimes: OpenTimesService,
  ) {}

  async of(
    agencyId: string,
    clientAccountId: string,
    query: OpenTimesQuery,
    zone: string,
  ): Promise<OpenTimes> {
    const hosts = await this.hosts.of(agencyId, clientAccountId);
    const hostIds = hosts.map((host) => host.id);
    return this.openTimes.of(agencyId, hostIds, query, zone);
  }
}
