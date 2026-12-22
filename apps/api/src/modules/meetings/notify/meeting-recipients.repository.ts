import { Inject, Injectable } from "@nestjs/common";
import {
  and,
  clientAccounts,
  clientStaff,
  eq,
  inArray,
  meetings,
  users,
  withTenant,
  type Db,
} from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";

export type MeetingRow = typeof meetings.$inferSelect;

/** Everyone a meeting's emails might go to, read once per event. */
export interface MeetingPeople {
  meeting: MeetingRow;
  owner: UserRow | null;
  /** Who on the client's team it's with, when staff chose someone. */
  attendee: UserRow | null;
  requester: UserRow | null;
  host: UserRow | null;
  actor: UserRow | null;
  /** Active staff on the client's team. */
  team: UserRow[];
}

@Injectable()
export class MeetingRecipientsRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  async peopleOf(
    agencyId: string,
    meetingId: string,
    actorUserId: string | null,
  ): Promise<MeetingPeople | null> {
    return withTenant(this.db, agencyId, async (tx) => {
      const [meeting] = await tx.select().from(meetings).where(eq(meetings.id, meetingId));
      if (!meeting) return null;
      const [account] = meeting.clientAccountId
        ? await tx
            .select()
            .from(clientAccounts)
            .where(eq(clientAccounts.id, meeting.clientAccountId))
        : [];
      const ids = [
        account?.ownerUserId,
        meeting.attendeeUserId,
        meeting.requestedByUserId,
        meeting.hostUserId,
        actorUserId,
      ].filter((id): id is string => !!id);
      const people = ids.length ? await tx.select().from(users).where(inArray(users.id, ids)) : [];
      const byId = (id: string | null | undefined) => people.find((p) => p.id === id) ?? null;
      const team = meeting.clientAccountId
        ? (
            await tx
              .select({ user: users })
              .from(clientStaff)
              .innerJoin(users, eq(users.id, clientStaff.userId))
              .where(
                and(
                  eq(clientStaff.clientAccountId, meeting.clientAccountId),
                  eq(users.status, "active"),
                ),
              )
          ).map((row) => row.user)
        : [];
      return {
        meeting,
        owner: byId(account?.ownerUserId),
        attendee: byId(meeting.attendeeUserId),
        requester: byId(meeting.requestedByUserId),
        host: byId(meeting.hostUserId),
        actor: byId(actorUserId),
        team,
      };
    });
  }

  async ownerOf(agencyId: string, clientAccountId: string): Promise<string | null> {
    return withTenant(this.db, agencyId, async (tx) => {
      const [row] = await tx
        .select({ owner: clientAccounts.ownerUserId })
        .from(clientAccounts)
        .where(eq(clientAccounts.id, clientAccountId));
      return row?.owner ?? null;
    });
  }

  /** Active staff on a client's team. */
  async teamOf(agencyId: string, clientAccountId: string): Promise<UserRow[]> {
    return withTenant(this.db, agencyId, async (tx) =>
      (
        await tx
          .select({ user: users })
          .from(clientStaff)
          .innerJoin(users, eq(users.id, clientStaff.userId))
          .where(and(eq(clientStaff.clientAccountId, clientAccountId), eq(users.status, "active")))
      ).map((row) => row.user),
    );
  }

  /** Active staff, for finding who may answer a request from a client nobody is assigned to. */
  async activeStaff(agencyId: string): Promise<UserRow[]> {
    return withTenant(this.db, agencyId, (tx) =>
      tx
        .select()
        .from(users)
        .where(and(eq(users.kind, "staff"), eq(users.status, "active"))),
    );
  }
}
