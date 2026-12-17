import { Injectable } from "@nestjs/common";
import type { AuditFilters, AuditPage, AuditQuery } from "@cpsdesk/contracts";
import type { AgencyRow } from "@cpsdesk/db";
import { pageFrom } from "../../core/http/paging";
import { AuditFiltersRepository } from "./history/audit-filters.repository";
import { AuditReferencesRepository } from "./history/audit-references.repository";
import { AuditRepository } from "./history/audit.repository";
import { changesOf, peopleIn, withNames } from "./presenting/audit-changes";
import { toAuditEvent } from "./presenting/audit-event";

@Injectable()
export class AuditService {
  constructor(
    private readonly events: AuditRepository,
    private readonly references: AuditReferencesRepository,
    private readonly filters: AuditFiltersRepository,
  ) {}

  /** A page of the history, each event with only the values Tracking may show. */
  async page(agency: Pick<AgencyRow, "id" | "timeZone">, query: AuditQuery): Promise<AuditPage> {
    const { page, tz, ...filter } = query;
    const timeZone = tz ?? agency.timeZone;
    const { items, total } = await this.events.page(agency.id, { ...filter, timeZone }, page);
    const changes = new Map(
      items.map((row) => [row.id, changesOf(row.action, row.before, row.after)]),
    );
    const [names, existing] = await Promise.all([
      this.references.names(agency.id, peopleIn([...changes.values()].flat())),
      this.references.existingTargets(agency.id, items),
    ]);
    const events = items.map((row) =>
      toAuditEvent(row, withNames(changes.get(row.id) ?? [], names), existing),
    );
    return pageFrom(events, total, page);
  }

  options(agency: AgencyRow): Promise<AuditFilters> {
    return this.filters.options(agency.id);
  }
}
