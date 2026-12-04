import { and, asc, eq, inArray, meetings, ne, sql, type TenantTx } from "@cpsdesk/db";

/** A time on a host's calendar; exceptId leaves out the meeting being moved. */
export interface HostTime {
  hostUserId: string;
  startsAt: Date;
  durationMinutes: number;
  exceptId?: string;
}

export type Clash = Pick<typeof meetings.$inferSelect, "id" | "topic" | "startsAt">;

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
