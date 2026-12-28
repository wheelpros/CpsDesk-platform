import type { ContentListQuery, ContentStage } from "@cpsdesk/contracts";
import {
  clientAccounts,
  contentPosts,
  eq,
  ilike,
  isNull,
  sql,
  type SQL,
  type TenantTx,
} from "@cpsdesk/db";
import { containsPattern } from "../../../core/http/paging";
import { isOnClientTeam, isTeammate, postStage, waitsFor } from "../content-scope";

type PostRow = typeof contentPosts.$inferSelect;

export interface CardRow {
  post: PostRow;
  stage: ContentStage;
  clientName: string | null;
  cover: { id: string | null; sha256: string | null };
  imageCount: number;
  done: number;
  team: number;
  /** The viewer has a part of their own in the post. */
  isTeammate: boolean;
  /** The viewer is on the client's team. */
  isOnClientTeam: boolean;
}

export const CARD_ORDER: Record<ContentListQuery["sort"], SQL[]> = {
  newest: [sql`"content_posts"."created_at" desc`],
  oldest: [sql`"content_posts"."created_at" asc`],
  date: [sql`"content_posts"."date" desc nulls last`, sql`"content_posts"."time" desc nulls last`],
  title: [sql`lower("content_posts"."title") asc`],
};

const coverId = sql<string | null>`(select f.id from content_files f
  where f.post_id = "content_posts"."id" and f.purpose = 'image' order by f.position, f.created_at limit 1)`;
const coverSha = sql<string | null>`(select f.sha256 from content_files f
  where f.post_id = "content_posts"."id" and f.purpose = 'image' order by f.position, f.created_at limit 1)`;
const imageCount = sql<number>`(select count(*)::int from content_files f
  where f.post_id = "content_posts"."id" and f.purpose = 'image')`;
const doneCount = sql<number>`(select count(*)::int from content_teammates t
  where t.post_id = "content_posts"."id" and t.status = 'done')`;
const teamCount = sql<number>`(select count(*)::int from content_teammates t
  where t.post_id = "content_posts"."id")`;

/** The Content page's search and filters as conditions; what isn't set adds none. */
export function filtersOf(query: ContentListQuery, viewerId: string): (SQL | undefined)[] {
  const client =
    query.client === "public"
      ? isNull(contentPosts.clientAccountId)
      : query.client
        ? eq(contentPosts.clientAccountId, query.client)
        : undefined;
  return [
    query.search ? ilike(contentPosts.title, containsPattern(query.search)) : undefined,
    query.type ? eq(contentPosts.type, query.type) : undefined,
    query.stage ? sql`${postStage} = ${query.stage}` : undefined,
    query.toAnswer ? waitsFor(viewerId) : undefined,
    client,
  ];
}

/** Posts with what a card shows: stage, client, cover, the team's progress and the viewer's part. */
export function cardsWhere(tx: TenantTx, viewerId: string, where: SQL | undefined) {
  return tx
    .select({
      post: contentPosts,
      stage: postStage,
      clientName: clientAccounts.name,
      coverId,
      coverSha,
      imageCount,
      done: doneCount,
      team: teamCount,
      isTeammate: isTeammate(viewerId),
      isOnClientTeam: isOnClientTeam(viewerId),
    })
    .from(contentPosts)
    .leftJoin(clientAccounts, eq(clientAccounts.id, contentPosts.clientAccountId))
    .where(where)
    .$dynamic();
}

export function toCard(row: {
  post: PostRow;
  stage: ContentStage;
  clientName: string | null;
  coverId: string | null;
  coverSha: string | null;
  imageCount: number;
  done: number;
  team: number;
  isTeammate: boolean;
  isOnClientTeam: boolean;
}): CardRow {
  return {
    post: row.post,
    stage: row.stage,
    clientName: row.clientName,
    cover: { id: row.coverId, sha256: row.coverSha },
    imageCount: row.imageCount,
    done: row.done,
    team: row.team,
    isTeammate: row.isTeammate,
    isOnClientTeam: row.isOnClientTeam,
  };
}
