import { Injectable } from "@nestjs/common";
import {
  AUDIT_ACTIONS,
  isAuditAction,
  type AuditEvent,
  type AuditFilters,
  type AuditPage,
  type AuditQuery,
} from "@cpsdesk/contracts";
import type { AgencyRow } from "@cpsdesk/db";
import { pageFrom } from "../../core/http/paging";
import { changesOf, peopleIn, withNames } from "./audit-changes";
import { AuditFiltersRepository } from "./audit-filters.repository";
import { AuditRepository, type AuditRow } from "./audit.repository";

@Injectable()
export class AuditService {
  constructor(
    private readonly events: AuditRepository,
    private readonly filters: AuditFiltersRepository,
  ) {}

  /** A page of the history, each event with only the values Tracking may show. */
  async page(agency: AgencyRow, query: AuditQuery): Promise<AuditPage> {
    const { page, tz, ...filter } = query;
    const timeZone = tz ?? agency.timeZone;
    const { items, total } = await this.events.page(agency.id, { ...filter, timeZone }, page);
    const changes = new Map(
      items.map((row) => [row.id, changesOf(row.action, row.before, row.after)]),
    );
    const [names, existing] = await Promise.all([
      this.events.names(agency.id, peopleIn([...changes.values()].flat())),
      this.events.existingTargets(agency.id, items),
    ]);
    const events = items.map((row) =>
      toEvent(row, withNames(changes.get(row.id) ?? [], names), existing),
    );
    return pageFrom(events, total, page);
  }

  options(agency: AgencyRow): Promise<AuditFilters> {
    return this.filters.options(agency.id);
  }
}

function toEvent(row: AuditRow, changes: AuditEvent["changes"], existing: Set<string>): AuditEvent {
  return {
    id: row.id,
    action: row.action,
    area: isAuditAction(row.action) ? AUDIT_ACTIONS[row.action].area : null,
    actor: {
      id: row.actorUserId,
      name: row.actorName,
      role: row.actorRole,
      company: row.actorCompany,
      removed: row.actorUserId !== null && !row.actorExists,
    },
    via: row.via,
    target: {
      type: row.targetType,
      id: row.targetId,
      label: row.targetLabel,
      exists: existing.has(`${row.targetType}:${row.targetId}`),
    },
    client:
      row.clientAccountId && row.clientName
        ? { id: row.clientAccountId, name: row.clientName }
        : null,
    changes,
    createdAt: row.createdAt.toISOString(),
  };
}
