import { Inject, Injectable } from "@nestjs/common";
import {
  and,
  asc,
  clientAccounts,
  eq,
  inArray,
  meetings,
  ne,
  recordAudit,
  sql,
  withTenant,
  type Actor,
  type Db,
  type TenantTx,
} from "@cpsdesk/db";
import { DB } from "../../core/database/database.module";
import { meetingScope } from "./meeting-scope";
import type { MeetingViewer } from "./meeting-viewer";

export type MeetingRow = typeof meetings.$inferSelect;
export type NewMeeting = typeof meetings.$inferInsert;

export interface MeetingWrite {
  change: MeetingChange;
  action: string;
  actor: Actor;
  needs?: HostTime | null;
}

/** A meeting with the names the pages show. */
export interface MeetingRecord extends MeetingRow {
  clientName: string | null;
  hostName: string | null;
  answeredByName: string | null;
}

/** What a write changes. The version moves on with every one. */
export type MeetingChange = Partial<
  Pick<
    MeetingRow,
    | "topic"
    | "notes"
    | "startsAt"
    | "durationMinutes"
    | "timeZone"
    | "status"
    | "hostUserId"
    | "answeredByUserId"
    | "answeredAt"
    | "attendeeMessage"
    | "cancelReason"
  >
>;

/** A time on a host's calendar; exceptId leaves out the meeting being moved. */
export interface HostTime {
  hostUserId: string;
  startsAt: Date;
  durationMinutes: number;
  exceptId?: string;
}

type Clash = Pick<MeetingRow, "id" | "topic" | "startsAt">;
export type InsertOutcome = { kind: "inserted"; id: string } | { kind: "clash"; clashes: Clash[] };
export type ChangeOutcome =
  { kind: "changed" } | { kind: "stale" } | { kind: "clash"; clashes: Clash[] };

const record = {
  meeting: meetings,
  clientName: clientAccounts.name,
  hostName: sql<string | null>`(select u.name from users u where u.id = ${meetings.hostUserId})`,
  answeredByName: sql<
    string | null
  >`(select u.name from users u where u.id = ${meetings.answeredByUserId})`,
};

type Selected = {
  meeting: MeetingRow;
  clientName: string | null;
  hostName: string | null;
  answeredByName: string | null;
};
const flatten = ({ meeting, ...names }: Selected): MeetingRecord => ({ ...meeting, ...names });

@Injectable()
export class MeetingsRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** Visible meetings starting between two instants. */
  async between(agencyId: string, viewer: MeetingViewer, from: Date, to: Date) {
    return withTenant(this.db, agencyId, async (tx) =>
      (
        await selectMeetings(tx)
          .where(
            and(
              meetingScope(viewer),
              sql`${meetings.startsAt} >= ${from.toISOString()}::timestamptz`,
              sql`${meetings.startsAt} < ${to.toISOString()}::timestamptz`,
            ),
          )
          .orderBy(asc(meetings.startsAt))
      ).map(flatten),
    );
  }

  /** One client's meetings starting between two instants, for their profile. */
  async ofClient(agencyId: string, clientAccountId: string, from: Date, to: Date) {
    return withTenant(this.db, agencyId, async (tx) =>
      (
        await selectMeetings(tx)
          .where(
            and(
              eq(meetings.clientAccountId, clientAccountId),
              sql`${meetings.startsAt} >= ${from.toISOString()}::timestamptz`,
              sql`${meetings.startsAt} < ${to.toISOString()}::timestamptz`,
            ),
          )
          .orderBy(asc(meetings.startsAt))
      ).map(flatten),
    );
  }

  /** Visible meetings still to come that are pending or confirmed. */
  async upcoming(agencyId: string, viewer: MeetingViewer, now: Date) {
    return withTenant(this.db, agencyId, async (tx) =>
      (
        await selectMeetings(tx)
          .where(
            and(
              meetingScope(viewer),
              inArray(meetings.status, ["pending", "confirmed"]),
              sql`${meetings.startsAt} > ${now.toISOString()}::timestamptz`,
            ),
          )
          .orderBy(asc(meetings.startsAt))
      ).map(flatten),
    );
  }

  async find(agencyId: string, viewer: MeetingViewer, id: string): Promise<MeetingRecord | null> {
    return withTenant(this.db, agencyId, async (tx) => {
      const [row] = await selectMeetings(tx).where(and(eq(meetings.id, id), meetingScope(viewer)));
      return row ? flatten(row) : null;
    });
  }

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
        action: `meeting.${meeting.source}`,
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

  /** The live meetings of some staff between two instants, for working out open times. */
  async busy(agencyId: string, hostIds: string[], from: Date, to: Date) {
    if (hostIds.length === 0) return [];
    return withTenant(this.db, agencyId, (tx) =>
      tx
        .select({
          hostUserId: meetings.hostUserId,
          startsAt: meetings.startsAt,
          durationMinutes: meetings.durationMinutes,
        })
        .from(meetings)
        .where(
          and(
            inArray(meetings.hostUserId, hostIds),
            inArray(meetings.status, ["pending", "confirmed"]),
            sql`${meetings.startsAt} < ${to.toISOString()}::timestamptz`,
            sql`${meetings.startsAt} + make_interval(mins => ${meetings.durationMinutes}) > ${from.toISOString()}::timestamptz`,
          ),
        ),
    );
  }
}

/**
 * The host's live meetings that overlap a time. Takes the host's calendar
 * until the transaction ends, so two bookings at once can't both find it free.
 */
export async function claimTime(tx: TenantTx, time: HostTime): Promise<Clash[]> {
  const { hostUserId, startsAt, durationMinutes, exceptId } = time;
  const endsAt = new Date(startsAt.getTime() + durationMinutes * 60_000);
  await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${hostUserId}, 0))`);
  return tx
    .select({ id: meetings.id, topic: meetings.topic, startsAt: meetings.startsAt })
    .from(meetings)
    .where(
      and(
        eq(meetings.hostUserId, hostUserId),
        inArray(meetings.status, ["pending", "confirmed"]),
        exceptId ? ne(meetings.id, exceptId) : undefined,
        sql`${meetings.startsAt} < ${endsAt.toISOString()}::timestamptz`,
        sql`${meetings.startsAt} + make_interval(mins => ${meetings.durationMinutes}) > ${startsAt.toISOString()}::timestamptz`,
      ),
    )
    .orderBy(asc(meetings.startsAt));
}

function selectMeetings(tx: TenantTx) {
  return tx
    .select(record)
    .from(meetings)
    .leftJoin(clientAccounts, eq(clientAccounts.id, meetings.clientAccountId));
}

/** What the audit log keeps: the facts, never a guest's email. */
function auditView(change: MeetingChange | NewMeeting) {
  const { topic, startsAt, durationMinutes, status, hostUserId } = change;
  return { topic, startsAt, durationMinutes, status, hostUserId };
}
