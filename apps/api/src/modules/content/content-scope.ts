import type { ContentStage } from "@cpsdesk/contracts";
import { currentAgency, sql, type SQL } from "@cpsdesk/db";
import type { ContentViewer } from "./content-viewer";

/*
 * The SQL side of who sees what, used by every content query. Columns are
 * named in full ("content_posts"."id"): inside a subquery an unqualified name
 * would bind to the subquery's own table.
 */

const agencyZone = sql`(select a.time_zone from agencies a where a.id = ${currentAgency})`;

/** The moment a dated post goes out, in the agency's time zone. */
const goesOutAt = sql`(("content_posts"."date" + coalesce("content_posts"."time", time '00:00'))
  at time zone ${agencyZone})`;

/** Published, and its date and time (if any) have come. */
export const postIsLive = sql<boolean>`("content_posts"."status" = 'published'
  and ("content_posts"."date" is null or ${goesOutAt} <= now()))`;

/** A post waiting for its client's answer shows as such whatever its status. */
export const postStage = sql<ContentStage>`case
  when "content_posts"."approval" = 'pending' then 'awaiting'
  when "content_posts"."status" = 'draft' then 'draft'
  when "content_posts"."date" is not null and ${goesOutAt} > now() then 'scheduled'
  else 'live' end`;

export const isOnPost = (userId: string) => sql<boolean>`("content_posts"."created_by" = ${userId}
  or exists (select 1 from content_teammates ct
    where ct.post_id = "content_posts"."id" and ct.user_id = ${userId}))`;

export const isOnClientTeam = (userId: string) => sql<boolean>`exists (select 1 from client_staff cs
  where cs.client_account_id = "content_posts"."client_account_id" and cs.user_id = ${userId})`;

/** What a client sees: their company's live posts and those they were asked about, and live public ones. */
export const clientSees = (clientAccountId: string) => sql<boolean>`(
  ("content_posts"."client_account_id" is null and ${postIsLive})
  or ("content_posts"."client_account_id" = ${clientAccountId}
    and (${postIsLive} or "content_posts"."approval" in ('pending', 'approved', 'changes_requested'))))`;

/** Posts waiting for this very person's answer; an ask that names nobody waits for all of them. */
export const waitsFor = (userId: string) => sql<boolean>`exists (
  select 1 from content_approval_rounds r
  where r.post_id = "content_posts"."id" and r.outcome is null
    and (r.asked_user_id is null or r.asked_user_id = ${userId}))`;

/** A draft stays with its author; the people on it see it once it moves on. */
const staffSees = (userId: string) => sql<boolean>`("content_posts"."created_by" = ${userId}
  or (${postStage} <> 'draft' and exists (select 1 from content_teammates ct
    where ct.post_id = "content_posts"."id" and ct.user_id = ${userId})))`;

/**
 * The posts a viewer may see. Staff: every post with content.view_all,
 * otherwise see staffSees. Clients: see clientSees.
 */
export function postScope(viewer: ContentViewer): SQL | undefined {
  if (viewer.kind === "client") return clientSees(viewer.clientAccountId);
  if (viewer.holds.has("content.view_all")) return undefined;
  return staffSees(viewer.id);
}
