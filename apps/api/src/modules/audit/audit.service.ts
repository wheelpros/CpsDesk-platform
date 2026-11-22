import { BadRequestException, Injectable } from "@nestjs/common";
import type { AuditEvent, AuditPage } from "@cpsdesk/contracts";
import { AuditRepository, type AuditCursor, type AuditRow } from "./audit.repository";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

@Injectable()
export class AuditService {
  constructor(private readonly events: AuditRepository) {}

  async page(agencyId: string, limit: number, before: string | undefined): Promise<AuditPage> {
    const rows = await this.events.page(agencyId, limit + 1, before ? decodeCursor(before) : null);
    const items = rows.slice(0, limit);
    const last = items.at(-1);
    return {
      items: items.map(toContract),
      nextCursor: rows.length > limit && last ? encodeCursor(last) : null,
    };
  }
}

function encodeCursor(row: AuditRow): string {
  return Buffer.from(`${row.createdAt.toISOString()}|${row.id}`).toString("base64url");
}

function decodeCursor(cursor: string): AuditCursor {
  const [createdAt, id] = Buffer.from(cursor, "base64url").toString().split("|");
  const date = new Date(createdAt ?? "");
  if (!id || !UUID.test(id) || Number.isNaN(date.getTime())) {
    throw new BadRequestException("before: not a cursor from this list");
  }
  return { createdAt: date, id };
}

function toContract(row: AuditRow): AuditEvent {
  return {
    id: row.id,
    action: row.action,
    actorUserId: row.actorUserId,
    actorName: row.actorName,
    targetType: row.targetType,
    targetId: row.targetId,
    before: row.before,
    after: row.after,
    via: row.via,
    createdAt: row.createdAt.toISOString(),
  };
}
