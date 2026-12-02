import { Inject, Injectable } from "@nestjs/common";
import { PAGE_SIZE, type ContentListQuery, type ContentStage } from "@cpsdesk/contracts";
import {
  and,
  asc,
  clientAccounts,
  contentApprovalRounds,
  contentFiles,
  contentPosts,
  count,
  desc,
  eq,
  ilike,
  isNull,
  sql,
  users,
  withTenant,
  type Db,
  type SQL,
  type TenantTx,
} from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";
import { containsPattern, offsetOf } from "../../../core/http/paging";
import { isOnClientTeam, isOnPost, postScope, postStage } from "../content-scope";
import type { ContentViewer } from "../content-viewer";
import { teammatesOf, type PostTeammateRow } from "./post-teammates";

export type PostRow = typeof contentPosts.$inferSelect;
export type ContentFileRow = typeof contentFiles.$inferSelect;

export interface RoundRow {
  round: typeof contentApprovalRounds.$inferSelect;
  askedBy: string | null;
  answeredBy: string | null;
}

export interface PostRecord {
  post: PostRow;
  stage: ContentStage;
  clientName: string | null;
  author: string | null;
  isOnPost: boolean;
  isOnClientTeam: boolean;
  files: ContentFileRow[];
  teammates: PostTeammateRow[];
  rounds: RoundRow[];
}

export interface CardRow {
  post: PostRow;
  stage: ContentStage;
  clientName: string | null;
  cover: { id: string | null; sha256: string | null };
  imageCount: number;
  done: number;
  team: number;
}

const ORDER: Record<ContentListQuery["sort"], SQL[]> = {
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

/** content_posts with what their cards and pages show. Every query runs inside the agency's transaction. */
@Injectable()
export class PostsRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  async page(agencyId: string, viewer: ContentViewer, query: ContentListQuery) {
    const visible = postScope(viewer);
    const where = and(visible, ...filtersOf(query));
    return withTenant(this.db, agencyId, async (tx) => {
      const rows = await cardsWhere(tx, where)
        .orderBy(...ORDER[query.sort], desc(contentPosts.id))
        .limit(PAGE_SIZE)
        .offset(offsetOf(query.page));
      const [total] = await tx.select({ n: count() }).from(contentPosts).where(where);
      const [awaiting] = await tx
        .select({ n: count() })
        .from(contentPosts)
        .where(and(visible, eq(contentPosts.approval, "pending")));
      return { rows: rows.map(toCard), total: total!.n, awaiting: awaiting!.n };
    });
  }

  /** Cards matching a condition of the caller's, newest first: the client profile's lists. */
  async cards(agencyId: string, where: SQL, page?: number) {
    return withTenant(this.db, agencyId, async (tx) => {
      const query = cardsWhere(tx, where).orderBy(
        sql`coalesce("content_posts"."date", "content_posts"."created_at"::date) desc`,
        desc(contentPosts.id),
      );
      const rows = page ? await query.limit(PAGE_SIZE).offset(offsetOf(page)) : await query;
      const [total] = await tx.select({ n: count() }).from(contentPosts).where(where);
      return { rows: rows.map(toCard), total: total!.n };
    });
  }

  async find(agencyId: string, viewer: ContentViewer, id: string): Promise<PostRecord | null> {
    const me = viewer.id;
    return withTenant(this.db, agencyId, async (tx) => {
      const [found] = await tx
        .select({
          post: contentPosts,
          stage: postStage,
          clientName: clientAccounts.name,
          author: users.name,
          isOnPost: isOnPost(me),
          isOnClientTeam: isOnClientTeam(me),
        })
        .from(contentPosts)
        .leftJoin(clientAccounts, eq(clientAccounts.id, contentPosts.clientAccountId))
        .leftJoin(users, eq(users.id, contentPosts.createdBy))
        .where(and(eq(contentPosts.id, id), postScope(viewer)));
      if (!found) return null;
      return {
        ...found,
        files: await tx
          .select()
          .from(contentFiles)
          .where(eq(contentFiles.postId, id))
          .orderBy(asc(contentFiles.position), asc(contentFiles.createdAt), asc(contentFiles.id)),
        teammates: await teammatesOf(tx, id),
        rounds: await roundsOf(tx, id),
      };
    });
  }
}

function filtersOf(query: ContentListQuery): (SQL | undefined)[] {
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
    client,
  ];
}

function cardsWhere(tx: TenantTx, where: SQL | undefined) {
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
    })
    .from(contentPosts)
    .leftJoin(clientAccounts, eq(clientAccounts.id, contentPosts.clientAccountId))
    .where(where)
    .$dynamic();
}

function toCard(row: {
  post: PostRow;
  stage: ContentStage;
  clientName: string | null;
  coverId: string | null;
  coverSha: string | null;
  imageCount: number;
  done: number;
  team: number;
}): CardRow {
  return {
    post: row.post,
    stage: row.stage,
    clientName: row.clientName,
    cover: { id: row.coverId, sha256: row.coverSha },
    imageCount: row.imageCount,
    done: row.done,
    team: row.team,
  };
}

async function roundsOf(tx: TenantTx, postId: string): Promise<RoundRow[]> {
  const rows = await tx
    .select({
      round: contentApprovalRounds,
      askedBy: sql<
        string | null
      >`(select u.name from users u where u.id = ${contentApprovalRounds.askedBy})`,
      answeredBy: sql<
        string | null
      >`(select u.name from users u where u.id = ${contentApprovalRounds.answeredBy})`,
    })
    .from(contentApprovalRounds)
    .where(eq(contentApprovalRounds.postId, postId))
    .orderBy(desc(contentApprovalRounds.askedAt), desc(contentApprovalRounds.id));
  return rows;
}
