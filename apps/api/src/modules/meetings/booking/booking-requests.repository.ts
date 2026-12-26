import { Inject, Injectable } from "@nestjs/common";
import {
  and,
  bookingRequestLinks,
  bookingRequests,
  clientAccounts,
  desc,
  eq,
  isNull,
  meetings,
  recordAudit,
  sql,
  users,
  withTenant,
  type Actor,
  type Db,
} from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";
import { claimTime, type HostTime } from "../host-time.repository";
import type { NewMeeting } from "../meeting-record";

export type BookingRequestRow = typeof bookingRequests.$inferSelect;
type NewBookingRequest = typeof bookingRequests.$inferInsert;

export interface BookingRequestRecord extends BookingRequestRow {
  clientName: string | null;
  attendeeName: string | null;
  hostName: string;
}

export type PickOutcome =
  { kind: "booked"; meetingId: string } | { kind: "closed" } | { kind: "taken" };

const withNames = {
  request: bookingRequests,
  clientName: clientAccounts.name,
  attendeeName: sql<
    string | null
  >`(select u.name from users u where u.id = ${bookingRequests.attendeeUserId})`,
  hostName: sql<string>`(select u.name from users u where u.id = ${bookingRequests.hostUserId})`,
};

@Injectable()
export class BookingRequestsRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  async create(
    agencyId: string,
    request: NewBookingRequest,
    link: { email: string; userId: string | null; tokenHash: string },
    actor: Actor,
  ): Promise<string> {
    return withTenant(this.db, agencyId, async (tx) => {
      const [row] = await tx
        .insert(bookingRequests)
        .values(request)
        .returning({ id: bookingRequests.id });
      await tx.insert(bookingRequestLinks).values({ agencyId, bookingRequestId: row!.id, ...link });
      await recordAudit(tx, agencyId, actor, {
        action: "booking_request.sent",
        targetType: "booking_request",
        targetId: row!.id,
        after: { topic: request.topic, windowFrom: request.windowFrom, windowTo: request.windowTo },
      });
      return row!.id;
    });
  }

  async forHost(agencyId: string, hostId: string, id: string) {
    return withTenant(this.db, agencyId, async (tx) => {
      const [row] = await tx
        .select({ request: bookingRequests, link: bookingRequestLinks })
        .from(bookingRequests)
        .innerJoin(
          bookingRequestLinks,
          eq(bookingRequestLinks.bookingRequestId, bookingRequests.id),
        )
        .where(and(eq(bookingRequests.id, id), eq(bookingRequests.hostUserId, hostId)));
      return row;
    });
  }

  /** Replace the bearer secret without creating a second appointment request. */
  async rotate(
    agencyId: string,
    hostId: string,
    id: string,
    previous: string,
    tokenHash: string,
    actor: Actor,
  ) {
    return withTenant(this.db, agencyId, async (tx) => {
      const [request] = await tx
        .select()
        .from(bookingRequests)
        .where(
          and(
            eq(bookingRequests.id, id),
            eq(bookingRequests.hostUserId, hostId),
            eq(bookingRequests.status, "open"),
          ),
        )
        .for("update");
      if (!request) return false;
      const [link] = await tx
        .update(bookingRequestLinks)
        .set({ tokenHash, openedAt: null })
        .where(
          and(
            eq(bookingRequestLinks.bookingRequestId, id),
            eq(bookingRequestLinks.tokenHash, previous),
            isNull(bookingRequestLinks.usedAt),
          ),
        )
        .returning({ id: bookingRequestLinks.id });
      if (!link) return false;
      await recordAudit(tx, agencyId, actor, {
        action: "booking_request.sent",
        targetType: "booking_request",
        targetId: id,
        after: { topic: request.topic, windowFrom: request.windowFrom, windowTo: request.windowTo },
      });
      return true;
    });
  }

  /** A host's requests, newest first. */
  async ofHost(agencyId: string, hostUserId: string): Promise<BookingRequestRecord[]> {
    return withTenant(this.db, agencyId, async (tx) =>
      (
        await tx
          .select(withNames)
          .from(bookingRequests)
          .leftJoin(clientAccounts, eq(clientAccounts.id, bookingRequests.clientAccountId))
          .where(eq(bookingRequests.hostUserId, hostUserId))
          .orderBy(desc(bookingRequests.createdAt), desc(bookingRequests.id))
          .limit(50)
      ).map(({ request, ...names }) => ({ ...request, ...names })),
    );
  }

  /** Withdraws an open request; its link stops working with it. */
  async cancel(agencyId: string, id: string, hostUserId: string, actor: Actor): Promise<boolean> {
    return withTenant(this.db, agencyId, async (tx) => {
      const [row] = await tx
        .update(bookingRequests)
        .set({ status: "cancelled" })
        .where(
          and(
            eq(bookingRequests.id, id),
            eq(bookingRequests.hostUserId, hostUserId),
            eq(bookingRequests.status, "open"),
          ),
        )
        .returning({ id: bookingRequests.id });
      if (!row) return false;
      await recordAudit(tx, agencyId, actor, {
        action: "booking_request.cancelled",
        targetType: "booking_request",
        targetId: id,
      });
      return true;
    });
  }

  /** Signed-in client people see only requests addressed to them at their current company.
   * Reading a list never opens the emailed link. */
  forRecipient(agencyId: string, accountId: string, userId: string, offset: number, id?: string) {
    return withTenant(this.db, agencyId, (tx) =>
      tx
        .select({
          request: bookingRequests,
          link: bookingRequestLinks,
          hostName: users.name,
          hostStatus: users.status,
        })
        .from(bookingRequests)
        .innerJoin(
          bookingRequestLinks,
          eq(bookingRequestLinks.bookingRequestId, bookingRequests.id),
        )
        .innerJoin(clientAccounts, eq(clientAccounts.id, bookingRequests.clientAccountId))
        .innerJoin(users, eq(users.id, bookingRequests.hostUserId))
        .where(
          and(
            eq(clientAccounts.id, accountId),
            sql`coalesce(${bookingRequests.attendeeUserId}, ${clientAccounts.ownerUserId}) = ${userId}`,
            eq(bookingRequestLinks.userId, userId),
            id ? eq(bookingRequests.id, id) : undefined,
          ),
        )
        .orderBy(desc(bookingRequests.createdAt), desc(bookingRequests.id))
        .offset(offset)
        .limit(11),
    );
  }

  /** The request behind a link, with who it's for. Marks the link opened the first time. */
  async byToken(agencyId: string, tokenHash: string) {
    return withTenant(this.db, agencyId, async (tx) => {
      const [found] = await tx
        .select({
          link: bookingRequestLinks,
          request: bookingRequests,
          hostName: users.name,
          hostStatus: users.status,
          meetingStartsAt: meetings.startsAt,
          attendeeName: sql<string | null>`coalesce(${bookingRequests.guestName},
            (select u.name from users u where u.id = ${bookingRequestLinks.userId}))`,
        })
        .from(bookingRequestLinks)
        .innerJoin(bookingRequests, eq(bookingRequests.id, bookingRequestLinks.bookingRequestId))
        .innerJoin(users, eq(users.id, bookingRequests.hostUserId))
        .leftJoin(meetings, eq(meetings.id, bookingRequests.meetingId))
        .where(eq(bookingRequestLinks.tokenHash, tokenHash));
      if (found && !found.link.openedAt) {
        await tx
          .update(bookingRequestLinks)
          .set({ openedAt: new Date() })
          .where(
            and(eq(bookingRequestLinks.id, found.link.id), isNull(bookingRequestLinks.openedAt)),
          );
      }
      return found ?? null;
    });
  }

  /**
   * Books the picked time and closes the request in one transaction; only
   * the first pick of an open request wins, and only while the host is free.
   */
  async pick(
    agencyId: string,
    requestId: string,
    linkId: string,
    tokenHash: string,
    meeting: NewMeeting,
    needs: HostTime,
    actor: Actor,
  ): Promise<PickOutcome> {
    return withTenant(this.db, agencyId, async (tx) => {
      if ((await claimTime(tx, needs)).length) return { kind: "taken" };
      // A resend may have replaced the link since the public page was opened.
      const [locked] = await tx
        .select({ id: bookingRequests.id })
        .from(bookingRequests)
        .where(eq(bookingRequests.id, requestId))
        .for("update");
      if (!locked) return { kind: "closed" };
      const [current] = await tx
        .select({ id: bookingRequestLinks.id })
        .from(bookingRequestLinks)
        .where(
          and(
            eq(bookingRequestLinks.id, linkId),
            eq(bookingRequestLinks.bookingRequestId, requestId),
            eq(bookingRequestLinks.tokenHash, tokenHash),
          ),
        );
      if (!current) return { kind: "closed" };
      const [open] = await tx
        .update(bookingRequests)
        .set({ status: "picked" })
        .where(and(eq(bookingRequests.id, requestId), eq(bookingRequests.status, "open")))
        .returning({ id: bookingRequests.id });
      if (!open) return { kind: "closed" };
      const [row] = await tx
        .insert(meetings)
        .values({ ...meeting, bookingRequestId: requestId })
        .returning({ id: meetings.id });
      await tx
        .update(bookingRequests)
        .set({ meetingId: row!.id })
        .where(eq(bookingRequests.id, requestId));
      await tx
        .update(bookingRequestLinks)
        .set({ usedAt: new Date() })
        .where(eq(bookingRequestLinks.id, linkId));
      await recordAudit(tx, agencyId, actor, {
        action: "meeting.booked",
        targetType: "meeting",
        targetId: row!.id,
        after: { topic: meeting.topic, startsAt: meeting.startsAt, hostUserId: meeting.hostUserId },
      });
      return { kind: "booked", meetingId: row!.id };
    });
  }

  async ownerOf(agencyId: string, clientAccountId: string) {
    return withTenant(this.db, agencyId, async (tx) => {
      const [row] = await tx
        .select({ id: users.id, name: users.name, email: users.email, locale: users.locale })
        .from(clientAccounts)
        .innerJoin(users, eq(users.id, clientAccounts.ownerUserId))
        .where(and(eq(clientAccounts.id, clientAccountId), eq(users.status, "active")));
      return row ?? null;
    });
  }
}
