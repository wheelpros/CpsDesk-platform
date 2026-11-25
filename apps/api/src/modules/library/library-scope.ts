import { sql, type SQL } from "@cpsdesk/db";
import type { LibraryViewer, StaffLibraryViewer } from "./library-viewer";

/*
 * The SQL side of who sees which file, used by every library query. Columns
 * are named in full: inside a subquery an unqualified name would bind to the
 * subquery's own table.
 */

/** A staff member's own files. The Director is no exception. */
export const ownFile = (viewer: StaffLibraryViewer): SQL =>
  sql`"library_files"."owner_user_id" = ${viewer.id}`;

/** A colleague's file that was shared with the team, or with this person by name. */
export const sharedByColleague = (viewer: StaffLibraryViewer): SQL =>
  sql`("library_files"."owner_user_id" <> ${viewer.id} and (
    "library_files"."team_access" = 'everyone'
    or ("library_files"."team_access" = 'people' and exists (
      select 1 from library_team_shares ts
      where ts.file_id = "library_files"."id" and ts.user_id = ${viewer.id}))))`;

/** What the Files page lists. */
export const inLibrary = (viewer: StaffLibraryViewer): SQL =>
  sql`(${ownFile(viewer)} or ${sharedByColleague(viewer)})`;

/** The clients a staff member may share with: the same reach as the Clients page. */
export function clientInReach(viewer: StaffLibraryViewer): SQL {
  if (viewer.seesAllClients) return sql`true`;
  return sql`exists (select 1 from client_staff cs
    where cs.client_account_id = "client_accounts"."id" and cs.user_id = ${viewer.id})`;
}

/** Shared with a client whose profile this staff member may open. */
function sharedWithReachableClient(viewer: StaffLibraryViewer): SQL {
  if (!viewer.opensClients) return sql`false`;
  const reach = viewer.seesAllClients
    ? sql`true`
    : sql`exists (select 1 from client_staff cs
        where cs.client_account_id = sh.client_account_id and cs.user_id = ${viewer.id})`;
  return sql`exists (select 1 from library_shares sh
    where sh.file_id = "library_files"."id" and ${reach})`;
}

/** Whether the viewer may look at and download a file. */
export function openableBy(viewer: LibraryViewer): SQL {
  if (viewer.kind === "client") {
    return sql`exists (select 1 from library_shares sh
      where sh.file_id = "library_files"."id" and sh.client_account_id = ${viewer.clientAccountId})`;
  }
  const library = viewer.hasFiles ? inLibrary(viewer) : sql`false`;
  return sql`(${library} or ${sharedWithReachableClient(viewer)})`;
}
