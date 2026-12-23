import { Inject, Injectable } from "@nestjs/common";
import {
  and,
  asc,
  desc,
  clientAccounts,
  eq,
  inArray,
  meetings,
  sql,
  withTenant,
  type Db,
  type TenantTx,
} from "@cpsdesk/db";
import { DB } from "../../core/database/database.module";
import type { MeetingRecord, MeetingRow } from "./meeting-record";
import { meetingScope } from "./rules/meeting-scope";
import type { MeetingViewer } from "./view/meeting-viewer";

const record = {
  meeting: meetings,
  clientName: clientAccounts.name,
  attendeeName: sql<
    string | null
  >`(select u.name from users u where u.id = ${meetings.attendeeUserId})`,
  requesterName: sql<
    string | null
  >`(select u.name from users u where u.id = ${meetings.requestedByUserId} and u.status = 'active')`,
  hostName: sql<string | null>`(select u.name from users u where u.id = ${meetings.hostUserId})`,
  answeredByName: sql<
    string | null
  >`(select u.name from users u where u.id = ${meetings.answeredByUserId})`,
  cancelledByName: sql<
    string | null
  >`(select u.name from users u where u.id = ${meetings.cancelledByUserId})`,
};

/** When a meeting was called off; ones cancelled before that was kept fall back to their last change. */
const calledOffAt = sql`coalesce(${meetings.cancelledAt}, ${meetings.answeredAt}, ${meetings.updatedAt})`;

type Selected = Omit<MeetingRecord, keyof MeetingRow> & { meeting: MeetingRow };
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

  /** Visible meetings still to come that are pending or confirmed; those without a time come last. */
  async upcoming(agencyId: string, viewer: MeetingViewer, now: Date) {
    return withTenant(this.db, agencyId, async (tx) =>
      (
        await selectMeetings(tx)
          .where(
            and(
              meetingScope(viewer),
              inArray(meetings.status, ["pending", "confirmed"]),
              stillToCome(now),
            ),
          )
          .orderBy(asc(meetings.startsAt), asc(meetings.createdAt))
      ).map(flatten),
    );
  }

  /** Visible meetings cancelled or declined since an instant, latest first. */
  async calledOff(agencyId: string, viewer: MeetingViewer, since: Date) {
    return withTenant(this.db, agencyId, async (tx) =>
      (
        await selectMeetings(tx)
          .where(
            and(
              meetingScope(viewer),
              inArray(meetings.status, ["cancelled", "declined"]),
              sql`${calledOffAt} >= ${since.toISOString()}::timestamptz`,
            ),
          )
          .orderBy(desc(calledOffAt))
      ).map(flatten),
    );
  }

  async find(agencyId: string, viewer: MeetingViewer, id: string): Promise<MeetingRecord | null> {
    return withTenant(this.db, agencyId, async (tx) => {
      const [row] = await selectMeetings(tx).where(and(eq(meetings.id, id), meetingScope(viewer)));
      return row ? flatten(row) : null;
    });
  }

  /** The live meetings of some staff between two instants, for working out open times. */
  async busy(agencyId: string, hostIds: string[], from: Date, to: Date) {
    if (hostIds.length === 0) return [];
    return withTenant(this.db, agencyId, (tx) =>
      tx
        .select({
          hostUserId: meetings.hostUserId,
          startsAt: sql<Date>`${meetings.startsAt}`.mapWith(meetings.startsAt),
          durationMinutes: sql<number>`${meetings.durationMinutes}`,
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

/** A request without a time never expires. */
export const stillToCome = (now: Date) =>
  sql`(${meetings.startsAt} is null or ${meetings.startsAt} > ${now.toISOString()}::timestamptz)`;

function selectMeetings(tx: TenantTx) {
  return tx
    .select(record)
    .from(meetings)
    .leftJoin(clientAccounts, eq(clientAccounts.id, meetings.clientAccountId));
}
