import { BadRequestException, Injectable } from "@nestjs/common";
import type { AgencyTimeZone } from "@cpsdesk/contracts";
import type { Actor } from "@cpsdesk/db";
import { TimeZoneRepository, type TimeZoneRow } from "./time-zone.repository";

/** The zone that decides the agency's day: detected once, then the Director's to change. */
@Injectable()
export class TimeZoneService {
  constructor(private readonly zones: TimeZoneRepository) {}

  async current(agencyId: string): Promise<AgencyTimeZone> {
    return toContract(await this.zones.read(agencyId));
  }

  async choose(agencyId: string, timeZone: string, actor: Actor): Promise<AgencyTimeZone> {
    await this.assertKnown(agencyId, timeZone);
    return toContract(await this.zones.choose(agencyId, timeZone, actor));
  }

  async detect(agencyId: string, timeZone: string, actor: Actor): Promise<AgencyTimeZone> {
    await this.assertKnown(agencyId, timeZone);
    return toContract(await this.zones.settle(agencyId, timeZone, actor));
  }

  /** Every date rule runs in the database, so a zone only the browser knows would break them. */
  private async assertKnown(agencyId: string, timeZone: string) {
    if (!(await this.zones.isKnown(agencyId, timeZone))) {
      throw new BadRequestException("timeZone: Choose a time zone from the list");
    }
  }
}

function toContract(row: TimeZoneRow): AgencyTimeZone {
  return { timeZone: row.timeZone, settled: row.timeZoneSetAt !== null };
}
