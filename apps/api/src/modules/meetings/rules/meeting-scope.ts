import { eq, sql, meetings, type SQL } from "@cpsdesk/db";
import type { MeetingViewer } from "../view/meeting-viewer";

/**
 * Which meetings a viewer sees. Clients: their own account's. Staff, whatever
 * their role: meetings they host or asked for, those of clients whose team
 * they are on, and with clients.view_all the unanswered requests of clients
 * with no active staff assigned, so those never sit unseen. One that is taken
 * back or declined stays readable, so the same staff can still see why.
 */
export function meetingScope(viewer: MeetingViewer): SQL {
  if (viewer.kind === "client") return eq(meetings.clientAccountId, viewer.clientAccountId);
  const unassigned = viewer.seesUnassigned
    ? sql`or (${meetings.requestedBy} = 'client' and ${meetings.status} in ('pending', 'cancelled', 'declined')
        and ${meetings.hostUserId} is null
        and not exists (select 1 from client_staff cs
          join users member on member.id = cs.user_id
          where cs.client_account_id = ${meetings.clientAccountId} and member.status = 'active'))`
    : sql``;
  return sql`(${meetings.hostUserId} = ${viewer.id}
    or ${meetings.requestedByUserId} = ${viewer.id}
    or exists (select 1 from client_staff cs
      where cs.client_account_id = ${meetings.clientAccountId} and cs.user_id = ${viewer.id})
    ${unassigned})`;
}
