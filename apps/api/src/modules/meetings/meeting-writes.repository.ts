import { Inject, Injectable } from "@nestjs/common";
import type { MeetingSource } from "@cpsdesk/contracts";
import { and, eq, meetings, recordAudit, sql, withTenant, type Actor, type Db } from "@cpsdesk/db";
import { DB } from "../../core/database/database.module";
import { claimTime, type HostTime } from "./host-time.repository";
import type {
  ChangeOutcome,
  InsertOutcome,
  MeetingChange,
  MeetingWrite,
  NewMeeting,
} from "./meeting-record";

const CREATED_ACTION = {
  direct: "meeting.scheduled",
  proposal: "meeting.proposed",
  request: "meeting.requested",
  booking: "meeting.booked",
} as const satisfies Record<MeetingSource, string>;

@Injectable()
export class MeetingWritesRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** Saves a meeting, unless the time it needs to itself is taken. */
  async insert(
    agencyId: string,
    meeting: NewMeeting,
    actor: Actor,
    needs: HostTime | null = null,
  ): Promise<InsertOutcome> {
    return withTenant(this.db, agencyId, async (tx) => {
      const clashes = needs ? await claimTime(tx, needs) : [];
      if (clashes.length) return { kind: "clash", clashes };
      const [row] = await tx.insert(meetings).values(meeting).returning({ id: meetings.id });
      await recordAudit(tx, agencyId, actor, {
        action: CREATED_ACTION[meeting.source],
        targetType: "meeting",
        targetId: row!.id,
        after: auditView(meeting),
      });
      return { kind: "inserted", id: row!.id };
    });
  }

  /**
   * Applies a change only to the version the person was looking at, so a
   * second answer or edit can't overwrite the first, and only if the time it
   * needs to itself is free.
   */
  async change(
    agencyId: string,
    id: string,
    version: number,
    write: MeetingWrite,
  ): Promise<ChangeOutcome> {
    const { change, action, actor, needs } = write;
    return withTenant(this.db, agencyId, async (tx) => {
      const clashes = needs ? await claimTime(tx, needs) : [];
      if (clashes.length) return { kind: "clash", clashes };
      const [row] = await tx
        .update(meetings)
        .set({ ...change, version: sql`${meetings.version} + 1`, updatedAt: new Date() })
        .where(and(eq(meetings.id, id), eq(meetings.version, version)))
        .returning({ id: meetings.id });
      if (!row) return { kind: "stale" };
      await recordAudit(tx, agencyId, actor, {
        action,
        targetType: "meeting",
        targetId: id,
        after: auditView(change),
      });
      return { kind: "changed" };
    });
  }
}

/** What the audit log keeps: the facts, never a guest's email. */
function auditView(change: MeetingChange | NewMeeting) {
  const { topic, startsAt, durationMinutes, status, hostUserId } = change;
  return { topic, startsAt, durationMinutes, status, hostUserId };
}
