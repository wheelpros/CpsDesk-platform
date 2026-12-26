import { Inject, Injectable } from "@nestjs/common";
import {
  alias,
  and,
  asc,
  eq,
  gt,
  inArray,
  meetings,
  recordAudit,
  sql,
  withTenant,
  type Actor,
  type Db,
} from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";

export interface HostedMeeting {
  id: string;
  topic: string;
  startsAt: Date;
  clashes: boolean;
}

const theirs = alias(meetings, "theirs");
const LIVE = ["pending", "confirmed"] as const;

/** The meetings ahead that someone hosts. */
@Injectable()
export class MeetingWorkRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** Clashes are with the meetings of the person who would take over. */
  async hostedBy(agencyId: string, userId: string, to: string | null): Promise<HostedMeeting[]> {
    return withTenant(this.db, agencyId, async (tx) => {
      const overlapping = tx
        .select({ one: sql`1` })
        .from(theirs)
        .where(
          and(
            eq(theirs.hostUserId, sql`${to}::uuid`),
            inArray(theirs.status, [...LIVE]),
            sql`${theirs.startsAt} < ${meetings.startsAt} + make_interval(mins => ${meetings.durationMinutes})`,
            sql`${theirs.startsAt} + make_interval(mins => ${theirs.durationMinutes}) > ${meetings.startsAt}`,
          ),
        );
      const rows = await tx
        .select({
          id: meetings.id,
          topic: meetings.topic,
          startsAt: meetings.startsAt,
          clashes: sql<boolean>`exists (${overlapping})`,
        })
        .from(meetings)
        .where(aheadOf(userId))
        .orderBy(asc(meetings.startsAt), asc(meetings.id));
      return rows.map((row) => ({ ...row, startsAt: row.startsAt! }));
    });
  }

  /** A new version for each, so an answer or edit opened before this is refused as outdated. */
  async replace(agencyId: string, from: string, to: string, actor: Actor): Promise<string[]> {
    return withTenant(this.db, agencyId, async (tx) => {
      const moved = await tx
        .update(meetings)
        .set({ hostUserId: to, version: sql`${meetings.version} + 1`, updatedAt: new Date() })
        .where(aheadOf(from))
        .returning({ id: meetings.id });
      for (const { id } of moved) {
        await recordAudit(tx, agencyId, actor, {
          action: "meeting.updated",
          targetType: "meeting",
          targetId: id,
          before: { hostUserId: from },
          after: { hostUserId: to },
        });
      }
      return moved.map((meeting) => meeting.id);
    });
  }
}

const aheadOf = (userId: string) =>
  and(
    eq(meetings.hostUserId, userId),
    inArray(meetings.status, [...LIVE]),
    gt(meetings.startsAt, new Date()),
  );
