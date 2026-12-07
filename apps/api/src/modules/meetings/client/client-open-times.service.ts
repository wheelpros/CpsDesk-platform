import { Injectable } from "@nestjs/common";
import type { OpenTimes, OpenTimesQuery } from "@cpsdesk/contracts";
import { OpenTimesService } from "../availability/open-times.service";
import { futureInstant } from "../rules/future-instant";
import { notAnOpenTime } from "../rules/meeting-errors";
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
    return this.openTimes.of(agencyId, await this.hostIds(agencyId, clientAccountId), query, zone);
  }

  /** The time asked for, if it is still one of the hosts' open times. */
  async check(
    agencyId: string,
    clientAccountId: string,
    value: string,
    durationMinutes: number,
  ): Promise<Date> {
    const startsAt = futureInstant(value);
    const hostIds = await this.hostIds(agencyId, clientAccountId);
    const free = await this.openTimes.hostsFreeAt(agencyId, hostIds, startsAt, durationMinutes);
    if (free.length === 0) throw notAnOpenTime();
    return startsAt;
  }

  private async hostIds(agencyId: string, clientAccountId: string): Promise<string[]> {
    return (await this.hosts.of(agencyId, clientAccountId)).map((host) => host.id);
  }
}
