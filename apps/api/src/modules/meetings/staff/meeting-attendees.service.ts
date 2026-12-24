import { Injectable } from "@nestjs/common";
import type { ClientMember, CreateMeeting } from "@cpsdesk/contracts";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { notFound } from "../../../core/http/not-found";
import { memberOf, membersOf } from "../../clients/client-members";
import { ClientsService } from "../../clients/clients.service";
import type { MeetingRecord } from "../meeting-record";

type ClientAttendee = Omit<Extract<CreateMeeting["attendee"], { kind: "client" }>, "kind">;

/** Who on a client's team a meeting is with, checked against the clients the booker sees. */
@Injectable()
export class MeetingAttendeesService {
  constructor(private readonly clients: ClientsService) {}

  /** A client the booker sees, on their team or any with clients.view_all, and who there it's with. */
  async clientSide(agencyId: string, user: UserRow, { clientAccountId, memberId }: ClientAttendee) {
    const client = await this.clients.visible(agencyId, user, clientAccountId);
    return {
      clientAccountId: client.account.id,
      attendeeUserId: memberId && memberOf(client, memberId).id,
    };
  }

  /** Who a meeting is with once it's edited. A guest's has nobody to choose from. */
  async afterEdit(
    agencyId: string,
    user: UserRow,
    { clientAccountId, attendeeUserId }: MeetingRecord,
    memberId: string | undefined,
  ) {
    if (!memberId || memberId === attendeeUserId) return attendeeUserId;
    if (!clientAccountId) throw notFound();
    return (await this.clientSide(agencyId, user, { clientAccountId, memberId })).attendeeUserId;
  }

  /** Whoever staff chose for a client's request, or the one who asked while they're still there. */
  async forRequest(
    agencyId: string,
    user: UserRow,
    request: { clientAccountId: string | null; requestedByUserId: string | null },
    memberId: string | undefined,
  ): Promise<ClientMember | null> {
    if (!request.clientAccountId) throw notFound();
    const client = await this.clients.visible(agencyId, user, request.clientAccountId);
    const wanted = memberId ?? request.requestedByUserId;
    const member = membersOf(client).find(({ id }) => id === wanted) ?? null;
    if (memberId && !member) throw notFound();
    return member;
  }
}
