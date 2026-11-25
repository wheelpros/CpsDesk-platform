import { sql, type SQL } from "@cpsdesk/db";
import type { StaffFormsViewer } from "./forms-viewer";

/*
 * The SQL side of who sees which form, used by every staff query. Columns are
 * named in full: inside a subquery an unqualified name would bind to the
 * subquery's own table.
 */

export const authoredBy = (viewer: StaffFormsViewer): SQL<boolean> =>
  sql<boolean>`"forms"."author_user_id" = ${viewer.id}`;

/** On the staff team of the form's client. */
const onClientTeam = (viewer: StaffFormsViewer): SQL<boolean> =>
  sql<boolean>`exists (select 1 from client_staff cs
    where cs.client_account_id = "forms"."client_account_id" and cs.user_id = ${viewer.id})`;

/** A client the viewer may build, edit and copy forms for. */
export const clientInScope = (viewer: StaffFormsViewer): SQL<boolean> =>
  viewer.seesAllClients ? sql<boolean>`true` : onClientTeam(viewer);

/** Answers are open to the client's team, the form's author and forms.responses. */
export const responseOpenTo = (viewer: StaffFormsViewer): SQL<boolean> =>
  viewer.readsAllResponses
    ? sql<boolean>`"forms"."status" = 'completed'`
    : sql<boolean>`("forms"."status" = 'completed' and (${authoredBy(viewer)} or ${onClientTeam(viewer)}))`;

/** What the Forms page lists and opens: own forms, answers the viewer may read, and for a reviewer all. */
export const listedFor = (viewer: StaffFormsViewer): SQL<boolean> =>
  viewer.reviews
    ? sql<boolean>`true`
    : sql<boolean>`(${authoredBy(viewer)} or ${responseOpenTo(viewer)})`;
